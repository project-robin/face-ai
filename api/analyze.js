// Shared modules
import { authenticateUser, supabase } from '../shared/auth/supabaseAuth.js';
import { validateImageData } from '../shared/validation/imageValidator.js';
import { COMBINED_ANALYSIS_PROMPT } from '../shared/prompts/combinedAnalysisPrompt.js';
import { DEMOGRAPHIC_DETECTION_PROMPT } from '../shared/prompts/demographicDetectionPrompt.js';
import { callGeminiSignatureAnalysisSDK, callGeminiDemographicDetectionSDK } from '../shared/gemini/geminiClientSDK.js';
import { injectProfileIntoPrompt } from '../shared/utils/profileFormatter.js';
import { processImageForAnalysis } from '../shared/utils/imageProcessor.js';
import { queryWithFileSearch } from '../shared/gemini/geminiFileSearchClient.js';

const STORAGE_BUCKET = 'analysis-photos';

function getFileExtension(mimeType) {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
}

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let uploadedStoragePath = null;

  try {
    // Authenticate user
    const user = await authenticateUser(req);

    const requestBody = req.body ?? {};
    const imageData = requestBody.imageData;
    const mimeType = requestBody.mimeType;
    const faceDataFromRequest = requestBody.faceData ?? null;

    if (!imageData || !mimeType) {
      return res.status(400).json({ 
        error: 'Missing required fields: imageData and mimeType',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate image data
    validateImageData(imageData);

    // Sanitize and normalize image data for analysis
    const processedImage = await processImageForAnalysis(imageData, mimeType);
    const sanitizedBase64 = processedImage.base64;
    const sanitizedMimeType = processedImage.mimeType;

    // Upload to Supabase Storage so the report is persisted even if the client disconnects
    const imageBuffer = Buffer.from(sanitizedBase64, 'base64');
    const fileExtension = getFileExtension(sanitizedMimeType);
    const storagePath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExtension}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, imageBuffer, {
        contentType: sanitizedMimeType,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('[API] Failed to upload analysis image:', uploadError);
      return res.status(500).json({
        error: 'Failed to process analysis image. Please try again.',
        code: 'IMAGE_UPLOAD_FAILED',
      });
    }

    uploadedStoragePath = storagePath;

    const { data: publicUrlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    const imagePublicUrl = publicUrlData?.publicUrl || null;

    // Fetch user profile for demographic-specific analysis
    let userProfile = null;
    try {
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('age, gender, ethnicity, skin_type, lifestyle_factors, health_goals')
        .eq('id', user.id)
        .single();
      
      if (!profileError && profile) {
        userProfile = profile;
      }
    } catch (profileErr) {
      console.log('[API] Profile fetch failed, continuing without demographics:', profileErr);
    }

    // Inject user profile into prompt for personalized analysis
    const personalizedPrompt = injectProfileIntoPrompt(COMBINED_ANALYSIS_PROMPT, userProfile);
    const faceData = faceDataFromRequest;

    // Pull grounded context from Gemini File Search (RAG) if store configured
    const storeName = process.env.STYLE_GUIDES_STORE_NAME || process.env.FILE_SEARCH_STORE_ID;
    let fileSearchContext = null;

    if (!storeName) {
      console.warn('[ANALYSIS] File Search: store env vars missing (STYLE_GUIDES_STORE_NAME or FILE_SEARCH_STORE_ID) – skipping RAG context');
    } else {
      try {
        console.log('[ANALYSIS] File Search: requesting grounded context', {
          storeName,
          hasUserProfile: !!userProfile,
          hasFaceData: !!faceData
        });

        const ragPrompt = `Provide the most relevant facial aesthetics principles, grooming guidance, and evidence-backed improvement recommendations from our style guides that can support an AI facial analysis. Focus on information that helps evaluate facial structure, grooming, and style decisions. User context: ${JSON.stringify({ demographics: userProfile, faceData })}`;

        fileSearchContext = await queryWithFileSearch({
          prompt: ragPrompt,
          storeName,
          imageData: sanitizedBase64,
          mimeType: sanitizedMimeType
        });

        const snippet = fileSearchContext?.text?.slice(0, 240) || '';
        console.log('[ANALYSIS] ✅ File Search context fetched', {
          citationCount: fileSearchContext?.citations?.length || 0,
          model: fileSearchContext?.model,
          textPreview: snippet.replace(/\s+/g, ' ').trim()
        });
      } catch (ragError) {
        console.warn('[ANALYSIS] File Search lookup failed – continuing without RAG context', {
          message: ragError.message,
          stack: ragError.stack
        });
      }
    }

    const promptWithContext = fileSearchContext?.text
      ? `${personalizedPrompt}\n\n# FILE SEARCH CONTEXT\n${fileSearchContext.text}\n\nUse the cited insights above (with citations) when crafting your clinical and signature analysis.`
      : personalizedPrompt;

    // Call Gemini API using Vercel AI SDK (type-safe with Zod validation)
    // Using combined analysis (legacy + signature) for comprehensive results
    const analysisResult = await callGeminiSignatureAnalysisSDK({
      prompt: promptWithContext,
      imageData: sanitizedBase64,
      mimeType: sanitizedMimeType
    });

    let demographics = null;
    try {
      demographics = await callGeminiDemographicDetectionSDK({
        prompt: DEMOGRAPHIC_DETECTION_PROMPT,
        imageData: sanitizedBase64,
        mimeType: sanitizedMimeType,
      });
    } catch (demographicError) {
      console.error('[API] Demographic detection failed, continuing without demographics:', demographicError);
    }

    const enrichedAnalysis = {
      ...analysisResult,
      demographics,
      fileSearchContext: fileSearchContext
        ? {
            summary: fileSearchContext.text,
            citations: fileSearchContext.citations,
            model: fileSearchContext.model,
          }
        : null,
    };

    // Persist report so it exists even if client navigation is interrupted
    // For signature analysis, we don't have numeric scores, so use null for legacy fields
    const insertPayload = {
      user_id: user.id,
      image_url: imagePublicUrl,
      overall_score: null,
      percentile: null,
      attractiveness_score: null,
      facial_harmony: null,
      skin_quality: null,
      analysis_data: enrichedAnalysis,
      playbook_data: null,
    };

    const { data: insertedReport, error: insertError } = await supabase
      .from('analysis_reports')
      .insert([insertPayload])
      .select()
      .single();

    if (insertError) {
      console.error('[API] Failed to save analysis report:', insertError);
      // Attempt cleanup of uploaded image to avoid orphaned files
      try {
        await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
      } catch (cleanupError) {
        console.error('[API] Failed to cleanup uploaded image after insert error:', cleanupError);
      }

      return res.status(500).json({
        error: 'Failed to save analysis report. Please try again.',
        code: 'REPORT_SAVE_FAILED',
      });
    }

    // Opportunistically update user demographics if we have confident detections
    if (demographics && (demographics.ethnicity || demographics.skinType)) {
      try {
        await supabase
          .from('user_profiles')
          .update({
            ethnicity: demographics.ethnicity ?? null,
            skin_type: demographics.skinType ?? null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id);
      } catch (updateError) {
        console.error('[API] Failed to update profile demographics:', updateError);
      }
    }

    uploadedStoragePath = null;

    res.status(200).json({
      reportId: insertedReport.id,
      imageUrl: imagePublicUrl,
      analysis: enrichedAnalysis,
    });
  } catch (error) {
    console.error('Analysis error:', error);

    if (typeof uploadedStoragePath === 'string') {
      try {
        await supabase.storage.from(STORAGE_BUCKET).remove([uploadedStoragePath]);
      } catch (cleanupError) {
        console.error('[API] Failed to cleanup uploaded image after error:', cleanupError);
      }
    }
    
    if (error.message === 'AUTH_REQUIRED') {
      return res.status(401).json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }
    
    if (error.message === 'INVALID_TOKEN') {
      return res.status(401).json({ 
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to analyze image. Please try again.',
      code: 'ANALYSIS_FAILED'
    });
  }
}

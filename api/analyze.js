// Shared modules
import { authenticateUser, supabase } from '../shared/auth/supabaseAuth.js';
import { validateImageData } from '../shared/validation/imageValidator.js';
import { COMBINED_ANALYSIS_PROMPT } from '../shared/prompts/combinedAnalysisPrompt.js';
import { DEMOGRAPHIC_DETECTION_PROMPT } from '../shared/prompts/enhancedDemographicPrompt.js';
import { callGeminiCombinedAnalysis, callGeminiDemographicDetectionSDK } from '../shared/gemini/geminiClientSDK.js';
import { injectProfileIntoPrompt } from '../shared/utils/profileFormatter.js';
import { processImageForAnalysis } from '../shared/utils/imageProcessor.js';
import { queryWithFileSearch } from '../shared/gemini/geminiFileSearchClient.js';
import { normalizeFaceGeometry, faceGeometryToPromptString } from '../shared/mediapipe/faceGeometryFormatter.js';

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
    let personalizedPrompt = injectProfileIntoPrompt(COMBINED_ANALYSIS_PROMPT, userProfile);
    const normalizedGeometry = normalizeFaceGeometry(faceDataFromRequest);

    const promptFaceData = normalizedGeometry
      ? faceGeometryToPromptString(normalizedGeometry)
      : 'null';
    personalizedPrompt = personalizedPrompt.replace('{{FACE_DATA}}', promptFaceData);

    // Enable file search tool for grounded analysis
    // The file search tool is now passed directly to the model (not a separate API call)
    // This enables automatic retrieval and citation in a single API call
    const fileSearchEnabled = !!(
      process.env.STYLE_GUIDES_STORE_NAME && 
      process.env.FILE_SEARCH_ENABLED !== 'false'
    );

    if (fileSearchEnabled) {
      console.log('[ANALYSIS] File Search tool enabled - responses will be grounded in style guides');
    } else {
      console.warn('[ANALYSIS] File Search disabled - using ungrounded analysis');
    }

    // Prompt already instructs model to use file search tool
    // No need for separate RAG call - tool is passed to model in callGeminiCombinedAnalysis

    // Call Gemini API using Vercel AI SDK (type-safe with Zod validation)
    // Using combined analysis (legacy + signature) for comprehensive results
    const combinedResult = await callGeminiCombinedAnalysis({
      prompt: personalizedPrompt,
      imageData: sanitizedBase64,
      mimeType: sanitizedMimeType,
      faceGeometry: normalizedGeometry || undefined,
    });

    // Demographics are now part of the combined result
    const existingDemographics = combinedResult.demographics || null;

    // CRITICAL FIX: Extract MediaPipe face shape directly from request (not from normalizedGeometry)
    // normalizedGeometry doesn't include the shape field, only landmarks/measurements
    const mediapipeFaceShape = typeof faceDataFromRequest?.shape === 'string' ? faceDataFromRequest.shape : null;
    const mediapipeConfidence = typeof faceDataFromRequest?.confidence === 'number' ? faceDataFromRequest.confidence : null;
    const mediapipeMeasurements = faceDataFromRequest?.measurements ?? normalizedGeometry?.measurements ?? null;

    let demographics = existingDemographics;
    if (mediapipeFaceShape || mediapipeConfidence || mediapipeMeasurements) {
      demographics = {
        ...(existingDemographics ?? {}),
        faceShape: mediapipeFaceShape ?? existingDemographics?.faceShape ?? null,
        faceShapeConfidence: mediapipeConfidence ?? existingDemographics?.faceShapeConfidence ?? null,
        faceShapeMeasurements: mediapipeMeasurements ?? existingDemographics?.faceShapeMeasurements ?? null,
      };

      console.log('[ANALYSIS] Face shape merge summary:', {
        mediapipeFaceShape,
        existingFaceShape: existingDemographics?.faceShape ?? null,
        finalFaceShape: demographics?.faceShape ?? null,
        hasMeasurements: !!demographics?.faceShapeMeasurements,
      });
    }

    const analysisUsage = combinedResult?.__usage || null;
    if (analysisUsage) {
      console.log('[ANALYSIS] Gemini usage (combined analysis)', {
        model: analysisUsage.model,
        promptTokens: analysisUsage.promptTokens,
        responseTokens: analysisUsage.responseTokens,
        totalTokens: analysisUsage.totalTokens
      });
    }

    const enrichedAnalysis = {
      ...combinedResult,
      faceGeometry: normalizedGeometry ?? null,
      demographics,
      fileSearchContext: combinedResult.fileSearchContext || null,
      groundingMetadata: combinedResult.fileSearchContext ? {
        isGrounded: combinedResult.fileSearchContext.isGrounded || false,
        citationCount: combinedResult.fileSearchContext.citationCount || 0,
        citations: combinedResult.fileSearchContext.citations || [],
        retrievedAt: new Date().toISOString()
      } : null,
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
      usageSummary: {
        analysis: analysisUsage ? {
          model: analysisUsage.model,
          promptTokens: analysisUsage.promptTokens,
          responseTokens: analysisUsage.responseTokens,
          totalTokens: analysisUsage.totalTokens
        } : null
      }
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

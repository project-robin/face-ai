// Shared modules
import { authenticateUser, supabase } from '../shared/auth/supabaseAuth.js';
import { validateImageData } from '../shared/validation/imageValidator.js';
import { callGeminiTransformationSDK } from '../shared/gemini/geminiClientSDK.js';
import { generateKieImageTransformation, isKieIntegrationEnabled } from '../shared/kie/kieImageClient.js';
import { buildTransformationPrompt, validateAnalysisForTransformation } from '../shared/utils/imagePromptBuilder.js';
import { processImageForAnalysis } from '../shared/utils/imageProcessor.js';

const transformationLimitsEnabled = process.env.ENABLE_TRANSFORMATION_LIMITS === 'true';
const disableTransformationLimits = !transformationLimitsEnabled;

// Simple security event logger for serverless
function logSecurityEvent(eventType, details, userId) {
  console.log(`[SECURITY] ${eventType}:`, {
    userId,
    timestamp: new Date().toISOString(),
    ...details
  });
}

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const startTime = Date.now();

  try {
    // Validate environment variables
    const kieApiKey = process.env.KIE_API_KEY;
    const useKieImage = isKieIntegrationEnabled();
    const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
    const hasGeminiKey = Boolean(geminiKey);
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

    // Check Supabase credentials (always required)
    if (!supabaseUrl || !supabaseKey) {
      console.error('[TRANSFORMATION] Missing Supabase credentials');
      return res.status(500).json({
        error: 'Server configuration error: Missing database credentials',
        code: 'MISSING_DB_CREDENTIALS'
      });
    }

    // Check API keys - either KIE or Gemini must be configured
    if (!kieApiKey && !geminiKey) {
      console.error('[TRANSFORMATION] Missing both KIE_API_KEY and GEMINI_API_KEY');
      return res.status(500).json({
        error: 'Server configuration error: No image generation API configured',
        code: 'MISSING_IMAGE_API'
      });
    }

    console.log('[TRANSFORMATION] Environment validated:', {
      hasKieKey: Boolean(kieApiKey),
      kieEnabled: useKieImage,
      hasGeminiKey,
      hasSupabase: Boolean(supabaseUrl && supabaseKey)
    });

    // Authenticate user
    const user = await authenticateUser(req);

    const { imageData, mimeType, analysisResults, reportId } = req.body;
    
    // Validate inputs
    if (!imageData || !mimeType || !analysisResults) {
      return res.status(400).json({ 
        error: 'Missing required fields: imageData, mimeType, analysisResults',
        code: 'MISSING_FIELDS'
      });
    }
    
    // Validate image data
    validateImageData(imageData);
    
    let creditsRemaining = null;
    const creditsUnlimited = disableTransformationLimits;

    if (!disableTransformationLimits) {
      const { data: creditCheck, error: creditError } = await supabase
        .rpc('check_transformation_credits', { p_user_id: user.id });
      
      if (creditError) {
        console.error('[TRANSFORMATION] Credit check error:', creditError);
        throw new Error('Failed to check transformation credits');
      }
      
      if (!creditCheck || !creditCheck[0] || !creditCheck[0].can_generate) {
        return res.status(429).json({
          error: 'Daily transformation limit reached. Upgrade to Premium for more credits.',
          code: 'CREDITS_EXHAUSTED',
          creditsRemaining: 0,
          creditsUnlimited: false
        });
      }

      creditsRemaining = creditCheck?.[0]?.credits_remaining ?? null;
    }
    
    // Validate analysis results for transformation
    const validation = validateAnalysisForTransformation(analysisResults);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.reason,
        code: 'INVALID_ANALYSIS'
      });
    }
    
    // For KIE: use original image (faster, smaller file size)
    // For Gemini: strip EXIF for security
    let sanitizedImageData = imageData;
    let sanitizedMimeType = mimeType;
    
    if (!useKieImage) {
      console.log('[TRANSFORMATION] Stripping EXIF from original image');
      const processed = await processImageForAnalysis(imageData, mimeType);
      sanitizedImageData = processed.base64;
      sanitizedMimeType = processed.mimeType;
    } else {
      console.log('[TRANSFORMATION] Using original image for KIE (no EXIF stripping needed)');
    }
    
    // Build transformation prompt
    const { prompt, appliedFeatures, improvementsCount } = buildTransformationPrompt(analysisResults);
    
    console.log('[TRANSFORMATION] Generating transformation:', {
      userId: user.id,
      appliedFeatures,
      improvementsCount
    });
    
    let transformationResult = null;
    let modelVersion = 'gemini-2.5-flash-image';

    // Check if KIE integration is enabled
    if (useKieImage) {
      try {
        console.log('[TRANSFORMATION] Attempting generation via KIE google/nano-banana-edit');
        const kieResult = await generateKieImageTransformation({
          prompt,
          imageData: sanitizedImageData,
          mimeType: sanitizedMimeType,
          userId: user.id,
        });

        if (kieResult?.success && kieResult?.imageData) {
          transformationResult = kieResult;
          modelVersion = 'kie.ai-google/nano-banana-edit';
          console.log('[TRANSFORMATION] KIE generation succeeded', {
            taskId: kieResult?.meta?.taskId,
            resultUrl: kieResult?.meta?.resultUrls?.[0],
          });
        }
      } catch (kieError) {
        console.error('[TRANSFORMATION] KIE generation failed:', kieError);

        // If KIE is explicitly enabled but Gemini is not available, throw error
        if (process.env.USE_KIE_IMAGE === 'true' && !hasGeminiKey) {
          throw new Error(`KIE image generation failed and no fallback available: ${kieError.message}`);
        }

        console.log('[TRANSFORMATION] Falling back to Gemini...');
      }
    }

    if (!transformationResult) {
      if (!hasGeminiKey) {
        throw new Error('No image generation service available. Configure KIE_API_KEY or GEMINI_API_KEY.');
      }

      console.log('[TRANSFORMATION] Calling Gemini 2.5 Flash Image API...');
      transformationResult = await callGeminiTransformationSDK({
        prompt,
        imageData: sanitizedImageData,
        mimeType: sanitizedMimeType
      });
      modelVersion = 'gemini-2.5-flash-image';
    }

    // Validate that we received image data
    if (!transformationResult.success || !transformationResult.imageData) {
      throw new Error('No image returned from transformation service');
    }

    const generatedImageBase64 = transformationResult.imageData;
    console.log('[TRANSFORMATION] Image generated successfully:', {
      mimeType: transformationResult.mimeType,
      dataLength: generatedImageBase64.length,
      hasTextResponse: !!transformationResult.textResponse
    });

    const generationDuration = Date.now() - startTime;
    
    // Save transformation to database
    const { data: savedTransformation, error: saveError } = await supabase
      .from('transformation_images')
      .insert({
        user_id: user.id,
        report_id: reportId || null,
        original_image: sanitizedImageData,
        generated_image: generatedImageBase64,
        applied_improvements: appliedFeatures,
        generation_prompt: prompt,
        generation_duration_ms: generationDuration,
        cost_cents: 3.90,
        model_version: modelVersion
      })
      .select()
      .single();
    
    if (saveError) {
      console.error('[TRANSFORMATION] Failed to save transformation:', saveError);
    }
    
    // Increment user's usage counter
    if (!disableTransformationLimits) {
      const { error: incrementError } = await supabase
        .rpc('increment_transformation_usage', { p_user_id: user.id });
      
      if (incrementError) {
        console.error('[TRANSFORMATION] Failed to increment usage:', incrementError);
      }
    }
    
    if (!disableTransformationLimits) {
      const { data: updatedCredits } = await supabase
        .rpc('check_transformation_credits', { p_user_id: user.id });

      creditsRemaining = updatedCredits?.[0]?.credits_remaining ?? creditsRemaining;
    }
    
    logSecurityEvent('transformation_generated', {
      appliedFeatures,
      durationMs: generationDuration,
      creditsRemaining: creditsRemaining ?? 0,
      creditsUnlimited,
      modelUsed: modelVersion
    }, user.id);
    
    res.json({
      success: true,
      originalImage: sanitizedImageData,
      generatedImage: generatedImageBase64,
      appliedImprovements: appliedFeatures,
      generationDuration,
      creditsRemaining,
      creditsUnlimited,
      transformationId: savedTransformation?.id,
      modelVersion
    });
    
  } catch (error) {
    console.error('[TRANSFORMATION] Error:', error);
    
    if (error.message === 'AUTH_REQUIRED') {
      return res.status(401).json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }
    
    logSecurityEvent('transformation_failed', {
      error: error.message,
      stack: error.stack
    }, req.user?.id);
    
    res.status(500).json({ 
      error: 'Failed to generate transformation. Please try again.',
      code: 'TRANSFORMATION_FAILED',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

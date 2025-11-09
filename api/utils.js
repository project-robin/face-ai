/**
 * Unified API Handler for Utility Endpoints
 * 
 * This consolidates multiple low-traffic endpoints into a single serverless function
 * to stay within Vercel's Hobby plan limit of 12 functions.
 * 
 * Consolidated endpoints:
 * - POST /api/utils/detect-demographics
 * - POST /api/utils/merge-face-shape
 * - GET  /api/utils/quota-status
 */

import { supabase, authenticateUser, authenticateUserMiddleware } from '../shared/auth/supabaseAuth.js';
import { validateImageData } from '../shared/validation/imageValidator.js';
import { callGeminiDemographicDetectionSDK } from '../shared/gemini/geminiClientSDK.js';
import { DEMOGRAPHIC_DETECTION_PROMPT } from '../shared/prompts/demographicDetectionPrompt.js';
import { FaceShapeMergeRequestSchema } from '../shared/schemas/faceShapeSchema.js';
import { processImageForAnalysis } from '../shared/utils/imageProcessor.js';

const ANALYSIS_QUOTA = 5;

/**
 * Main handler - routes to sub-handlers based on path
 */
export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Extract action from query parameter
  const { action } = req.query;

  try {
    switch (action) {
      case 'detect-demographics':
        return await handleDetectDemographics(req, res);
      
      case 'merge-face-shape':
        return await handleMergeFaceShape(req, res);
      
      case 'quota-status':
        return await handleQuotaStatus(req, res);
      
      default:
        return res.status(404).json({
          error: 'Unknown action. Valid actions: detect-demographics, merge-face-shape, quota-status',
          code: 'INVALID_ACTION'
        });
    }
  } catch (error) {
    console.error('[UTILS] Error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
}

/**
 * Handle demographic detection
 * POST /api/utils?action=detect-demographics
 */
async function requireAuthenticatedUser(req, res) {
  try {
    const user = await authenticateUser(req);
    return { user };
  } catch (error) {
    if (error.message === 'AUTH_REQUIRED') {
      res.status(401).json({
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    } else if (error.message === 'INVALID_TOKEN') {
      res.status(401).json({
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    } else {
      res.status(500).json({
        error: 'Authentication failed',
        code: 'AUTH_FAILED'
      });
    }

    return { error: true };
  }
}

async function handleDetectDemographics(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  try {
    // Authenticate user
    const auth = await requireAuthenticatedUser(req, res);
    if (auth.error) return;

    const { imageData, mimeType } = req.body;

    if (!imageData || !mimeType) {
      return res.status(400).json({
        error: 'Missing required fields: imageData and mimeType',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate image data (throw mode)
    validateImageData(imageData, true);

    // Strip EXIF metadata
    console.log('[UTILS-DEMOGRAPHICS] Stripping EXIF metadata');
    const processed = await processImageForAnalysis(imageData, mimeType);
    const sanitizedImageData = processed.base64;
    const sanitizedMimeType = processed.mimeType;

    // Call Gemini for demographic detection
    const result = await callGeminiDemographicDetectionSDK({
      prompt: DEMOGRAPHIC_DETECTION_PROMPT,
      imageData: sanitizedImageData,
      mimeType: sanitizedMimeType
    });

    console.log('[UTILS-DEMOGRAPHICS] Detection successful');

    return res.status(200).json({
      demographics: result.demographics,
      model: result.model
    });

  } catch (error) {
    console.error('[UTILS-DEMOGRAPHICS] Error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to detect demographics',
      code: 'DETECTION_ERROR'
    });
  }
}

/**
 * Handle face shape merge
 * POST /api/utils?action=merge-face-shape
 */
async function handleMergeFaceShape(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  try {
    // Authenticate user
    const auth = await requireAuthenticatedUser(req, res);
    if (auth.error) return;

    // Validate request body
    const validationResult = FaceShapeMergeRequestSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request body',
        details: validationResult.error.errors,
        code: 'VALIDATION_ERROR'
      });
    }

    const { reportId, mediapipeFaceShape, mediapipeConfidence, mediapipeMeasurements } = validationResult.data;

    // Verify report belongs to user
    const { data: report, error: fetchError } = await supabase
      .from('analysis_reports')
      .select('id, user_id')
      .eq('id', reportId)
      .single();

    if (fetchError || !report) {
      return res.status(404).json({
        error: 'Report not found',
        code: 'REPORT_NOT_FOUND'
      });
    }

    if (report.user_id !== auth.user.id) {
      return res.status(403).json({
        error: 'Unauthorized access to report',
        code: 'FORBIDDEN'
      });
    }

    // Update report with MediaPipe face shape data
    const { error: updateError } = await supabase
      .from('analysis_reports')
      .update({
        face_shape: mediapipeFaceShape,
        face_shape_confidence: mediapipeConfidence,
        face_shape_measurements: mediapipeMeasurements,
        updated_at: new Date().toISOString()
      })
      .eq('id', reportId);

    if (updateError) {
      console.error('[UTILS-MERGE] Update error:', updateError);
      return res.status(500).json({
        error: 'Failed to update report',
        code: 'UPDATE_ERROR'
      });
    }

    console.log('[UTILS-MERGE] Face shape merged successfully:', {
      reportId,
      faceShape: mediapipeFaceShape,
      confidence: mediapipeConfidence
    });

    return res.status(200).json({
      success: true,
      reportId,
      faceShape: mediapipeFaceShape,
      confidence: mediapipeConfidence
    });

  } catch (error) {
    console.error('[UTILS-MERGE] Error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to merge face shape',
      code: 'MERGE_ERROR'
    });
  }
}

/**
 * Handle quota status check
 * GET /api/utils?action=quota-status
 */
async function handleQuotaStatus(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  try {
    // Authenticate user
    const auth = await requireAuthenticatedUser(req, res);
    if (auth.error) return;

    // Count user's analyses
    const { count, error } = await supabase
      .from('analysis_reports')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', auth.user.id);

    if (error) {
      console.error('[UTILS-QUOTA] Error counting analyses:', error);
      return res.status(500).json({
        error: 'Failed to check quota',
        code: 'QUOTA_CHECK_ERROR'
      });
    }

    const remaining = Math.max(0, ANALYSIS_QUOTA - count);
    const isExceeded = count >= ANALYSIS_QUOTA;

    return res.status(200).json({
      used: count,
      limit: ANALYSIS_QUOTA,
      remaining: remaining,
      exceeded: isExceeded
    });

  } catch (error) {
    console.error('[UTILS-QUOTA] Error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to check quota',
      code: 'QUOTA_ERROR'
    });
  }
}

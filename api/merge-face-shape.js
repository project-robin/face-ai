import { createClient } from '@supabase/supabase-js';
import { FaceShapeMergeRequestSchema } from '../shared/schemas/faceShapeSchema.js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('[MERGE-FACE-SHAPE] Missing Supabase configuration');
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Authenticate user from request
 */
async function authenticateUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Missing or invalid Authorization header');
  }

  const token = authHeader.split(' ')[1];

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    throw new Error('Invalid or expired token');
  }

  return data.user;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ status: 'error', error: 'Method not allowed' });
    return;
  }

  try {
    const user = await authenticateUser(req);
    const { reportId, faceShape, confidence, measurements, processingTime } = req.body || {};

    // Validate request data
    try {
      FaceShapeMergeRequestSchema.parse({
        reportId,
        faceShape,
        confidence,
        measurements,
        processingTime
      });
    } catch (validationError) {
      console.error('[MERGE] Validation error:', validationError);
      res.status(400).json({
        status: 'error',
        error: 'Invalid face shape data format',
        details: validationError.message
      });
      return;
    }

    // Verify report belongs to user
    const { data: report, error: fetchError } = await supabase
      .from('analysis_reports')
      .select('id, user_id')
      .eq('id', reportId)
      .single();

    if (fetchError || !report) {
      console.error('[MERGE] Report not found:', reportId);
      res.status(404).json({
        status: 'error',
        error: 'Analysis report not found'
      });
      return;
    }

    if (report.user_id !== user.id) {
      console.error('[MERGE] Unauthorized access attempt:', {
        reportId,
        userId: user.id,
        reportUserId: report.user_id
      });
      res.status(403).json({
        status: 'error',
        error: 'Unauthorized access to report'
      });
      return;
    }

    // CRITICAL: Also update analysis_data.demographics to include MediaPipe face shape
    // This ensures Report Detail page can display demographics correctly
    const { data: currentReport } = await supabase
      .from('analysis_reports')
      .select('analysis_data')
      .eq('id', reportId)
      .single();

    const analysisData = currentReport?.analysis_data || {};
    const existingDemographics = analysisData.demographics || {};
    
    // Merge MediaPipe face shape into demographics object
    const updatedDemographics = {
      ...existingDemographics,
      faceShape: faceShape,
      faceShapeConfidence: confidence,
      faceShapeMeasurements: measurements
    };
    
    analysisData.demographics = updatedDemographics;

    // Update report with face shape data (including landmarks and JSONB demographics)
    const updateData = {
      face_shape: faceShape,
      face_shape_confidence: confidence,
      face_shape_measurements: measurements,
      face_shape_method: 'mediapipe',
      analysis_data: analysisData,  // Update JSONB with merged demographics
      updated_at: new Date().toISOString()
    };

    // Include landmarks if available
    if (req.body.landmarks && Array.isArray(req.body.landmarks)) {
      updateData.face_shape_landmarks = req.body.landmarks;
      console.log('[MERGE] Including', req.body.landmarks.length, 'landmarks');
    }

    const { error: updateError } = await supabase
      .from('analysis_reports')
      .update(updateData)
      .eq('id', reportId);

    if (updateError) {
      console.error('[MERGE] Database update failed:', updateError);
      res.status(500).json({
        status: 'error',
        error: 'Failed to update analysis report'
      });
      return;
    }

    console.log('[MERGE] Face shape merged successfully:', {
      reportId,
      faceShape,
      confidence,
      userId: user.id
    });

    res.status(200).json({
      status: 'success',
      message: 'Face shape merged successfully'
    });

  } catch (error) {
    console.error('[MERGE] Unexpected error:', error);
    res.status(500).json({
      status: 'error',
      error: 'Internal server error',
      message: error.message
    });
  }
}

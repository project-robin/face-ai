-- Migration: Add face_shape columns to analysis_reports
-- Purpose: Store MediaPipe face shape detection results
-- Date: 2025-01-05

-- Add face shape columns to analysis_reports
ALTER TABLE public.analysis_reports
ADD COLUMN IF NOT EXISTS face_shape TEXT,
ADD COLUMN IF NOT EXISTS face_shape_confidence NUMERIC(3, 2),
ADD COLUMN IF NOT EXISTS face_shape_measurements JSONB,
ADD COLUMN IF NOT EXISTS face_shape_method TEXT;

-- Add comments
COMMENT ON COLUMN public.analysis_reports.face_shape IS 'Detected face shape: oval, round, square, heart, diamond, rectangular, or triangle';
COMMENT ON COLUMN public.analysis_reports.face_shape_confidence IS 'Confidence score for face shape detection (0.0 - 1.0)';
COMMENT ON COLUMN public.analysis_reports.face_shape_measurements IS 'Raw facial measurements from MediaPipe (faceLength, faceWidth, jawAngle, etc.)';
COMMENT ON COLUMN public.analysis_reports.face_shape_method IS 'Detection method used: mediapipe or ai';

-- Create index for queries filtering by face shape
CREATE INDEX IF NOT EXISTS idx_analysis_reports_face_shape 
ON public.analysis_reports(face_shape);

-- Create index for JSONB measurements (if needed for advanced queries)
CREATE INDEX IF NOT EXISTS idx_analysis_reports_face_shape_measurements
ON public.analysis_reports USING GIN (face_shape_measurements);

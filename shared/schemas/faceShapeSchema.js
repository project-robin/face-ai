/**
 * Face Shape Schema
 * Zod validation schemas for face shape data
 */

import { z } from 'zod';

/**
 * Face shape type enum
 */
export const FaceShapeType = z.enum([
  'oval',
  'round',
  'square',
  'heart',
  'diamond',
  'rectangular',
  'triangle'
]);

/**
 * Face measurements schema
 */
export const FaceMeasurementsSchema = z.object({
  faceLength: z.number().positive().describe('Vertical distance from forehead to chin'),
  faceWidth: z.number().positive().describe('Horizontal distance across cheekbones'),
  lengthToWidthRatio: z.number().positive().describe('Face length divided by face width'),
  jawAngle: z.number().min(90).max(180).describe('Gonial angle in degrees'),
  cheekboneWidth: z.number().positive().describe('Width at cheekbone prominence'),
  foreheadWidth: z.number().positive().describe('Width at forehead'),
  chinWidth: z.number().positive().describe('Width at chin/jaw'),
  jawlineWidth: z.number().positive().optional().describe('Width of the jawline'),
  jawlineToCheekRatio: z.number().positive().optional().describe('Ratio of jawline width to cheekbone width'),
});

/**
 * Face shape result schema (from MediaPipe)
 */
export const FaceShapeResultSchema = z.object({
  shape: FaceShapeType,
  confidence: z.number().min(0).max(1).describe('Confidence score (0-1)'),
  measurements: FaceMeasurementsSchema,
  method: z.literal('mediapipe').describe('Detection method used'),
  processingTime: z.number().positive().describe('Processing time in milliseconds')
});

/**
 * Face shape merge request schema
 */
export const FaceShapeMergeRequestSchema = z.object({
  reportId: z.string().uuid().describe('Analysis report ID'),
  faceShape: FaceShapeType,
  confidence: z.number().min(0).max(1),
  measurements: FaceMeasurementsSchema,
  processingTime: z.number().positive().optional()
});

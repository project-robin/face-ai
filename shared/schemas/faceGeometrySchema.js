/**
 * Face Geometry Schema
 * Canonical DTO for MediaPipe-derived facial geometry passed into Gemini.
 */

import { z } from 'zod';

export const LandmarkTupleSchema = z.tuple([
  z.number().finite().describe('Normalized X coordinate'),
  z.number().finite().describe('Normalized Y coordinate'),
  z.number().finite().describe('Normalized Z coordinate'),
]);

export const SkinRegionSchema = z.object({
  name: z.string().min(1).describe('Friendly identifier for the region'),
  area: z.number().nonnegative().describe('Normalized area of the polygon'),
  centroid: LandmarkTupleSchema.describe('Centroid of the region polygon'),
  landmarkIndices: z
    .array(z.number().int().nonnegative())
    .min(3)
    .describe('Indices of landmarks that define the region boundary'),
});

export const FaceMeasurementsSchema = z.object({
  faceLength: z.number().positive().describe('Forehead to chin distance'),
  faceWidth: z.number().positive().describe('Cheekbone width'),
  lengthToWidthRatio: z
    .number()
    .positive()
    .describe('Ratio used for oval/rectangular classification'),
  jawAngle: z
    .number()
    .min(0)
    .max(180)
    .describe('Gonial angle in degrees'),
  cheekboneWidth: z.number().positive(),
  foreheadWidth: z.number().positive(),
  chinWidth: z.number().positive(),
  jawlineWidth: z.number().positive().optional(),
  jawlineToCheekRatio: z.number().positive().optional(),
  skinRegions: z.record(SkinRegionSchema).optional(),
});

export const FaceGeometrySchema = z.object({
  geometryVersion: z
    .string()
    .min(1)
    .describe('Semantic version of the geometry DTO (e.g., "1.0.0")'),
  detectionMethod: z
    .enum(['mediapipe-face-landmarker'])
    .describe('Source algorithm used for extraction'),
  landmarks478: z
    .array(LandmarkTupleSchema)
    .min(478)
    .describe('Full set of 478 normalized landmarks'),
  measurements: FaceMeasurementsSchema.describe('Derived anthropometric measurements'),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe('Overall confidence score from MediaPipe classification'),
  processingTimeMs: z
    .number()
    .nonnegative()
    .describe('MediaPipe processing time in milliseconds'),
  timestamp: z
    .string()
    .datetime()
    .optional()
    .describe('ISO timestamp when geometry was computed'),
});

export default FaceGeometrySchema;

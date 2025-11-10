/**
 * Face Geometry Formatter
 * Normalizes MediaPipe output into the canonical FaceGeometrySchema DTO
 * and prepares prompt-friendly JSON strings.
 */

import { FaceGeometrySchema } from '../schemas/faceGeometrySchema.js';

const GEOMETRY_VERSION = '1.0.0';

function coerceLandmarkTuple(landmark) {
  if (!Array.isArray(landmark) || landmark.length < 2) {
    return null;
  }

  const [x, y, z = 0] = landmark;
  if (typeof x !== 'number' || typeof y !== 'number') {
    return null;
  }

  return [Number(x), Number(y), Number(z || 0)];
}

function asPositive(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return value;
}

function sanitizeMeasurements(rawMeasurements = {}) {
  const sanitized = {
    faceLength: asPositive(rawMeasurements.faceLength),
    faceWidth: asPositive(rawMeasurements.faceWidth),
    lengthToWidthRatio: asPositive(rawMeasurements.lengthToWidthRatio),
    jawAngle: asPositive(rawMeasurements.jawAngle),
    cheekboneWidth: asPositive(rawMeasurements.cheekboneWidth),
    foreheadWidth: asPositive(rawMeasurements.foreheadWidth),
    chinWidth: asPositive(rawMeasurements.chinWidth),
    ...(rawMeasurements.jawlineWidth !== undefined
      ? { jawlineWidth: asPositive(rawMeasurements.jawlineWidth) }
      : {}),
    ...(rawMeasurements.jawlineToCheekRatio !== undefined
      ? { jawlineToCheekRatio: asPositive(rawMeasurements.jawlineToCheekRatio) }
      : {}),
    ...(rawMeasurements.skinRegions ? { skinRegions: rawMeasurements.skinRegions } : {}),
  };

  const requiredKeys = ['faceLength', 'faceWidth', 'lengthToWidthRatio', 'jawAngle', 'cheekboneWidth', 'foreheadWidth', 'chinWidth'];
  const missing = requiredKeys.filter((key) => !sanitized[key]);

  if (missing.length > 0) {
    console.warn('[FaceGeometry] Missing critical measurements:', missing);
    return null;
  }

  return sanitized;
}

export function normalizeFaceGeometry(rawFaceData) {
  if (!rawFaceData || !Array.isArray(rawFaceData.landmarks)) {
    return null;
  }

  const landmarks = rawFaceData.landmarks
    .map(coerceLandmarkTuple)
    .filter(Boolean);

  if (landmarks.length < 3) {
    return null;
  }

  const measurements = sanitizeMeasurements(rawFaceData.measurements);
  if (!measurements) {
    return null;
  }

  const geometryCandidate = {
    geometryVersion: GEOMETRY_VERSION,
    detectionMethod: 'mediapipe-face-landmarker',
    landmarks478: landmarks,
    measurements,
    confidence: typeof rawFaceData.confidence === 'number' ? rawFaceData.confidence : 0,
    processingTimeMs: Math.round(rawFaceData.processingTime ?? 0),
    timestamp: rawFaceData.timestamp || new Date().toISOString(),
  };

  const parsed = FaceGeometrySchema.safeParse(geometryCandidate);
  if (!parsed.success) {
    console.warn('[FaceGeometry] Validation failed, skipping structured geometry.', {
      issues: parsed.error.issues,
    });
    return null;
  }

  return parsed.data;
}

export function faceGeometryToPromptString(faceGeometry) {
  if (!faceGeometry) {
    return 'null';
  }

  return JSON.stringify(faceGeometry, null, 2);
}

export default {
  normalizeFaceGeometry,
  faceGeometryToPromptString,
};

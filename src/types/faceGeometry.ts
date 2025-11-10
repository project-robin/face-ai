/**
 * Face Geometry Types
 * Mirrors FaceGeometrySchema for TypeScript consumers.
 */

export type LandmarkTuple = [number, number, number];

export interface SkinRegion {
  name: string;
  area: number;
  centroid: LandmarkTuple;
  landmarkIndices: number[];
}

export interface FaceMeasurements {
  faceLength: number;
  faceWidth: number;
  lengthToWidthRatio: number;
  jawAngle: number;
  cheekboneWidth: number;
  foreheadWidth: number;
  chinWidth: number;
  jawlineWidth?: number;
  jawlineToCheekRatio?: number;
  skinRegions?: Record<string, SkinRegion>;
}

export interface FaceGeometry {
  geometryVersion: string;
  detectionMethod: 'mediapipe-face-landmarker';
  landmarks478: LandmarkTuple[];
  measurements: FaceMeasurements;
  confidence: number;
  processingTimeMs: number;
  timestamp?: string;
}

export interface FaceGeometrySummary {
  faceShape: string | null;
  faceShapeConfidence: number | null;
  faceShapeMeasurements?: FaceMeasurements;
}

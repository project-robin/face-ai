/**
 * Face Shape Detection Types
 * TypeScript interfaces for MediaPipe-based face shape analysis
 */

export type FaceShapeType = 
  | 'oval'
  | 'round'
  | 'square'
  | 'heart'
  | 'diamond'
  | 'rectangular'
  | 'triangle';

export type Landmark = [number, number, number];

export interface SkinRegion {
  name: string;
  area: number;
  centroid: Landmark;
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
  jawlineWidth?: number; // Optional for backward compatibility
  jawlineToCheekRatio?: number; // Optional for backward compatibility
  skinRegions?: Record<string, SkinRegion>; // Optional skin region data
}

export interface FaceShapeResult {
  shape: FaceShapeType;
  confidence: number;
  measurements: FaceMeasurements;
  landmarks?: number[][];
  processingTime: number;
  method: 'mediapipe';
}

export interface FaceShapeError {
  code: 'NO_FACE_DETECTED' | 'MEDIAPIPE_LOAD_FAILED' | 'PROCESSING_ERROR' | 'LOW_CONFIDENCE';
  message: string;
  fallbackRecommended: boolean;
}

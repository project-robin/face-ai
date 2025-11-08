/**
 * Face Shape Resolution Utility
 * 
 * SINGLE SOURCE OF TRUTH for face shape data across the application.
 * Ensures consistency between Result screen, Report screen, and all other components.
 * 
 * Priority hierarchy:
 * 1. Database face_shape columns (MediaPipe-derived, most authoritative)
 * 2. demographics.faceShape (from canonical snapshot)
 * 3. signature.faceShape (fallback for display consistency)
 * 4. null (truly no face detected)
 */

import type { DemographicDetection } from '../services/demographicsService';
import type { SignatureAnalysis } from '../types/signature';
import type { AnalysisResult } from '../services/geminiService';

export interface FaceShapeData {
  faceShape: string | null;
  faceShapeConfidence: number | null;
  faceShapeMeasurements?: any;
}

export interface FaceShapeSourcePriority {
  dbColumns?: {
    face_shape?: string | null;
    face_shape_confidence?: number | null;
    face_shape_measurements?: any;
  };
  demographics?: DemographicDetection | null;
  signature?: SignatureAnalysis | null;
  analysisData?: any;
}

/**
 * Resolve face shape from multiple potential sources with priority hierarchy.
 * This function ensures that Result and Report screens always show the same value.
 * 
 * @param sources Object containing potential face shape sources in priority order
 * @returns Resolved face shape data with source tracking
 */
export function resolveFaceShape(sources: FaceShapeSourcePriority): FaceShapeData & { source: string } {
  // Priority 1: Database columns (most authoritative - directly from MediaPipe)
  if (sources.dbColumns?.face_shape) {
    console.log('[FaceShapeResolver] Using DB columns (MediaPipe)');
    return {
      faceShape: sources.dbColumns.face_shape,
      faceShapeConfidence: sources.dbColumns.face_shape_confidence ?? null,
      faceShapeMeasurements: sources.dbColumns.face_shape_measurements,
      source: 'database_columns',
    };
  }

  // Priority 2: Demographics object (canonical snapshot)
  if (sources.demographics?.faceShape) {
    console.log('[FaceShapeResolver] Using demographics.faceShape');
    return {
      faceShape: sources.demographics.faceShape,
      faceShapeConfidence: sources.demographics.faceShapeConfidence ?? null,
      faceShapeMeasurements: sources.demographics.faceShapeMeasurements,
      source: 'demographics',
    };
  }

  // Priority 3: Signature faceShape (fallback for consistency with Result screen)
  if (sources.signature?.faceShape) {
    console.log('[FaceShapeResolver] Using signature.faceShape (fallback)');
    return {
      faceShape: sources.signature.faceShape,
      faceShapeConfidence: null, // Signature doesn't have confidence
      faceShapeMeasurements: undefined,
      source: 'signature',
    };
  }

  // Priority 4: Check analysis_data.signature (for saved reports)
  if (sources.analysisData) {
    const extractedSignature = extractSignatureFromAnalysis(sources.analysisData);
    if (extractedSignature?.faceShape) {
      console.log('[FaceShapeResolver] Using analysis_data.signature.faceShape (fallback)');
      return {
        faceShape: extractedSignature.faceShape,
        faceShapeConfidence: null,
        faceShapeMeasurements: undefined,
        source: 'analysis_signature',
      };
    }
  }

  // No face shape found
  console.log('[FaceShapeResolver] No face shape found in any source');
  return {
    faceShape: null,
    faceShapeConfidence: null,
    faceShapeMeasurements: undefined,
    source: 'none',
  };
}

/**
 * Extract signature from combined or single-format analysis data
 */
function extractSignatureFromAnalysis(analysisData: any): SignatureAnalysis | null {
  if (!analysisData) return null;

  // Check if it's combined format
  if (analysisData.signature && typeof analysisData.signature === 'object') {
    return analysisData.signature as SignatureAnalysis;
  }

  // Check if the analysis data itself is a signature
  if (
    analysisData.aestheticArchetype &&
    analysisData.signatureTraits &&
    analysisData.colorPalette
  ) {
    return analysisData as SignatureAnalysis;
  }

  return null;
}

/**
 * Merge face shape data into demographics object for display.
 * Ensures demographics always has the most authoritative face shape.
 * 
 * @param demographics Existing demographics object
 * @param faceShapeData Resolved face shape data
 * @returns Updated demographics with face shape
 */
export function mergeFaceShapeIntoDemographics(
  demographics: DemographicDetection | null,
  faceShapeData: FaceShapeData
): DemographicDetection {
  const base = demographics || {
    ethnicity: null,
    ethnicityConfidence: null,
    skinType: null,
    skinTypeConfidence: null,
    fitzpatrickType: null,
    faceShape: null,
    faceShapeConfidence: null,
    faceShapeMeasurements: undefined,
    hairType: null,
    hairTypeConfidence: null,
    explanation: null,
    reviewRecommended: false,
  };

  return {
    ...base,
    faceShape: faceShapeData.faceShape ?? base.faceShape,
    faceShapeConfidence: faceShapeData.faceShapeConfidence ?? base.faceShapeConfidence,
    faceShapeMeasurements: faceShapeData.faceShapeMeasurements ?? base.faceShapeMeasurements,
  };
}

/**
 * Get display-ready face shape for UI components.
 * Returns human-readable label or "Not detected".
 * 
 * @param sources Face shape sources
 * @returns Display string for UI
 */
export function getFaceShapeDisplay(sources: FaceShapeSourcePriority): string {
  const resolved = resolveFaceShape(sources);
  
  if (!resolved.faceShape) {
    return 'Not detected';
  }

  // Capitalize first letter
  return resolved.faceShape.charAt(0).toUpperCase() + resolved.faceShape.slice(1);
}

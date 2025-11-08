import type { AnalysisResult } from '../services/geminiService';
import type { DemographicDetection } from '../services/demographicsService';
import type { SignatureAnalysis } from '../types/signature';
import type { AdaptivePlaybook } from '../types/playbook';
import { resolveFaceShape, mergeFaceShapeIntoDemographics } from '../utils/faceShapeResolver';

// Combined analysis may be:
// - pure legacy (AnalysisResult)
// - pure signature (SignatureAnalysis)
// - combined { legacy, signature }
export interface CombinedAnalysis {
  legacy?: AnalysisResult | null;
  signature?: SignatureAnalysis | null;
}

export interface CanonicalDemographics extends DemographicDetection {
  // Ensure optional fields exist in shape expected by consumers
  faceShape: string | null;
  faceShapeConfidence: number | null;
  faceShapeMeasurements?: any;
}

export interface ReportSnapshot {
  // Mirrors analysis_reports schema + enriched JSON
  id?: string;
  userId?: string;
  createdAt?: string;

  imageUrl?: string | null;

  // Canonical analysis payload used by all views
  analysis: CombinedAnalysis;

  // Canonical demographics used by AI Demographics / face shape UI
  demographics: CanonicalDemographics | null;

  // Saved adaptive playbook (if generated)
  playbook: AdaptivePlaybook | null;

  // Flattened face shape columns (kept in sync with demographics)
  faceShape?: string | null;
  faceShapeConfidence?: number | null;
  faceShapeMeasurements?: any;
  faceShapeLandmarks?: number[][];
}

/**
 * Detect if analysis is combined (legacy + signature)
 */
export function isCombinedAnalysis(analysis: any): analysis is { legacy: AnalysisResult; signature: SignatureAnalysis } {
  return !!analysis && typeof analysis === 'object' && 'legacy' in analysis && 'signature' in analysis;
}

/**
 * Detect if analysis is signature-only
 */
export function isSignatureAnalysis(analysis: any): analysis is SignatureAnalysis {
  return !!analysis
    && typeof analysis === 'object'
    && 'aestheticArchetype' in analysis
    && 'signatureTraits' in analysis;
}

/**
 * Normalize any incoming analysis into CombinedAnalysis
 * Used by both ResultsPage and ReportDetail so they never diverge.
 */
export function extractAnalysisFormat(analysis: any): CombinedAnalysis {
  if (!analysis) {
    return { legacy: null, signature: null };
  }

  if (isCombinedAnalysis(analysis)) {
    return {
      legacy: (analysis.legacy as AnalysisResult) ?? null,
      signature: (analysis.signature as SignatureAnalysis) ?? null,
    };
  }

  if (isSignatureAnalysis(analysis)) {
    return {
      legacy: null,
      signature: analysis as SignatureAnalysis,
    };
  }

  return {
    legacy: analysis as AnalysisResult,
    signature: null,
  };
}

/**
 * Merge two demographics objects.
 * CRITICAL: For face shape fields, base (MediaPipe) takes priority over overrides (AI)
 * because AI explicitly returns null for face shape, and we must preserve MediaPipe data.
 * For other fields, second argument overrides first when non-null/defined.
 */
export function mergeDemographics(
  base: DemographicDetection | null | undefined,
  overrides: Partial<DemographicDetection> | null | undefined
): CanonicalDemographics | null {
  const a = base || ({} as DemographicDetection);
  const b = overrides || {};

  const merged: CanonicalDemographics = {
    ethnicity: pick(b.ethnicity, a.ethnicity, null),
    ethnicityConfidence: pick(b.ethnicityConfidence, a.ethnicityConfidence, null),
    skinType: pick(b.skinType, a.skinType, null),
    skinTypeConfidence: pick(b.skinTypeConfidence, a.skinTypeConfidence, null),
    fitzpatrickType: pick(b.fitzpatrickType, a.fitzpatrickType, null),
    // CRITICAL: Prioritize base (MediaPipe) for face shape to prevent AI null from overwriting
    faceShape: pick(a.faceShape, b.faceShape, null),
    faceShapeConfidence: pick(a.faceShapeConfidence, b.faceShapeConfidence, null),
    faceShapeMeasurements: pick(
      (a as any).faceShapeMeasurements,
      (b as any).faceShapeMeasurements,
      undefined
    ),
    hairType: pick(b.hairType, a.hairType, null),
    hairTypeConfidence: pick(b.hairTypeConfidence, a.hairTypeConfidence, null),
    explanation: pick(b.explanation, a.explanation, null),
    reviewRecommended: pick(
      b.reviewRecommended,
      a.reviewRecommended,
      false
    ),
  };

  // If everything is null/undefined and no measurements, treat as null
  const allNull =
    merged.ethnicity == null &&
    merged.skinType == null &&
    merged.fitzpatrickType == null &&
    merged.faceShape == null &&
    merged.hairType == null &&
    !merged.faceShapeMeasurements &&
    !merged.explanation &&
    !merged.reviewRecommended;

  return allNull ? null : merged;
}

/**
 * Apply MediaPipe/db face shape as authoritative where present.
 * - dbFaceShape* usually come from merge-face-shape or saveResults.
 * - existing contains AI demographics / previous values.
 */
export function applyFaceShapePriority(
  existing: CanonicalDemographics | null,
  dbFaceShape?: {
    face_shape?: string | null;
    face_shape_confidence?: number | null;
    face_shape_measurements?: any;
  }
): CanonicalDemographics | null {
  if (!existing && !dbFaceShape?.face_shape) {
    return existing;
  }

  const base: CanonicalDemographics =
    existing || {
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

  const merged: CanonicalDemographics = {
    ...base,
    faceShape: dbFaceShape?.face_shape ?? base.faceShape ?? null,
    faceShapeConfidence:
      dbFaceShape?.face_shape_confidence ??
      base.faceShapeConfidence ??
      null,
    faceShapeMeasurements:
      dbFaceShape?.face_shape_measurements ??
      base.faceShapeMeasurements,
  };

  return merged;
}

/**
 * Build a canonical snapshot from pieces on the Results page.
 * This is what should be persisted via reportsService.saveReport.
 */
export function buildReportSnapshot(params: {
  userId: string;
  analysis: any;
  demographics: DemographicDetection | null;
  playbook: AdaptivePlaybook | null;
  imageUrl?: string | null;
  faceLandmarks?: number[][] | null;
}): ReportSnapshot {
  const { userId, analysis, demographics, playbook, imageUrl, faceLandmarks } = params;

  const combined = extractAnalysisFormat(analysis);
  
  // CRITICAL: Use centralized face shape resolver to ensure consistency
  // This guarantees that the saved demographics will always have the face shape,
  // even if it comes from signature as a fallback
  const resolvedFaceShape = resolveFaceShape({
    demographics: demographics ?? undefined,
    signature: combined.signature ?? undefined,
    analysisData: analysis,
  });

  // Merge resolved face shape into demographics to ensure it's always present
  const canonical = mergeFaceShapeIntoDemographics(
    demographics,
    resolvedFaceShape
  );

  console.log('[buildReportSnapshot] Face shape resolution:', {
    inputDemographicsFaceShape: demographics?.faceShape,
    signatureFaceShape: combined.signature?.faceShape,
    resolvedFaceShape: resolvedFaceShape.faceShape,
    resolvedSource: resolvedFaceShape.source,
    finalCanonicalFaceShape: canonical.faceShape,
  });

  return {
    userId,
    analysis: {
      legacy: combined.legacy || null,
      signature: combined.signature || null,
    },
    demographics: canonical,
    playbook: playbook || null,
    imageUrl: imageUrl ?? null,
    faceShape: canonical.faceShape ?? null,
    faceShapeConfidence: canonical.faceShapeConfidence ?? null,
    faceShapeMeasurements: canonical.faceShapeMeasurements,
    faceShapeLandmarks: faceLandmarks && faceLandmarks.length > 0 ? faceLandmarks : undefined,
  };
}

/**
 * Utility: pick first non-undefined value, otherwise fallback, then default.
 */
function pick<T>(...values: (T | null | undefined)[]): T {
  for (const v of values) {
    if (v !== undefined && v !== null) {
      return v;
    }
  }
  return values[values.length - 1] as T;
}
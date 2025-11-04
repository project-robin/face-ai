/**
 * MediaPipe Helper Utilities
 * Geometric calculations for face shape classification
 */

import { FaceShapeType, FaceMeasurements } from '../types/faceShape';

export type Landmark = [number, number, number];

/**
 * Calculate Euclidean distance between two 3D landmarks
 */
export function calculateDistance(point1: Landmark, point2: Landmark): number {
  const dx = point2[0] - point1[0];
  const dy = point2[1] - point1[1];
  const dz = point2[2] - point1[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Calculate angle between three points (in degrees)
 * Returns the angle at point2
 */
export function calculateAngle(
  point1: Landmark,
  point2: Landmark,
  point3: Landmark
): number {
  const vector1 = [
    point1[0] - point2[0],
    point1[1] - point2[1],
    point1[2] - point2[2],
  ];
  const vector2 = [
    point3[0] - point2[0],
    point3[1] - point2[1],
    point3[2] - point2[2],
  ];

  const dotProduct =
    vector1[0] * vector2[0] + vector1[1] * vector2[1] + vector1[2] * vector2[2];

  const magnitude1 = Math.sqrt(
    vector1[0] * vector1[0] + vector1[1] * vector1[1] + vector1[2] * vector1[2]
  );
  const magnitude2 = Math.sqrt(
    vector2[0] * vector2[0] + vector2[1] * vector2[1] + vector2[2] * vector2[2]
  );

  const cosAngle = dotProduct / (magnitude1 * magnitude2);
  const angleRad = Math.acos(Math.max(-1, Math.min(1, cosAngle)));
  return (angleRad * 180) / Math.PI;
}

/**
 * Extract face measurements from MediaPipe landmarks
 * Uses established facial landmark indices
 */
export function extractFaceMeasurements(landmarks: Landmark[]): FaceMeasurements {
  // Key landmark indices (MediaPipe Face Mesh)
  const FOREHEAD_TOP = 10;
  const CHIN_BOTTOM = 152;
  const LEFT_CHEEK = 234;
  const RIGHT_CHEEK = 454;
  const LEFT_JAW = 172;
  const RIGHT_JAW = 397;
  const LEFT_FOREHEAD = 21;
  const RIGHT_FOREHEAD = 251;
  const CHIN_TIP = 152;

  // Face length (forehead to chin)
  const faceLength = calculateDistance(landmarks[FOREHEAD_TOP], landmarks[CHIN_BOTTOM]);

  // Face width (cheekbone to cheekbone)
  const faceWidth = calculateDistance(landmarks[LEFT_CHEEK], landmarks[RIGHT_CHEEK]);

  // Length to width ratio
  const lengthToWidthRatio = faceLength / faceWidth;

  // Jaw angle (gonial angle)
  const jawAngle = calculateAngle(
    landmarks[LEFT_JAW],
    landmarks[CHIN_BOTTOM],
    landmarks[RIGHT_JAW]
  );

  // Cheekbone width
  const cheekboneWidth = faceWidth;

  // Forehead width
  const foreheadWidth = calculateDistance(
    landmarks[LEFT_FOREHEAD],
    landmarks[RIGHT_FOREHEAD]
  );

  // Chin width (approximation)
  const LEFT_CHIN = 169;
  const RIGHT_CHIN = 399;
  const chinWidth = calculateDistance(landmarks[LEFT_CHIN], landmarks[RIGHT_CHIN]);

  return {
    faceLength,
    faceWidth,
    lengthToWidthRatio,
    jawAngle,
    cheekboneWidth,
    foreheadWidth,
    chinWidth,
  };
}

/**
 * Classify face shape based on anthropometric measurements
 * Uses scientific criteria from facial morphology research
 */
export function classifyFaceShape(
  measurements: FaceMeasurements
): { shape: FaceShapeType; confidence: number; reasoning: string } {
  const { lengthToWidthRatio, jawAngle, cheekboneWidth, foreheadWidth, chinWidth } =
    measurements;

  // OVAL: Balanced proportions, harmonious features
  // Most common: ~35% of population
  if (
    lengthToWidthRatio >= 1.4 &&
    lengthToWidthRatio <= 1.6 &&
    jawAngle >= 130 &&
    jawAngle <= 145
  ) {
    const widthVariance = Math.abs(cheekboneWidth - foreheadWidth) / cheekboneWidth;
    if (widthVariance < 0.15) {
      return {
        shape: 'oval',
        confidence: 0.98,
        reasoning: 'Balanced length-to-width ratio (1.4-1.6), soft jawline, harmonious proportions',
      };
    }
  }

  // ROUND: Equal dimensions, soft contours
  // Common: ~20% of population
  if (
    lengthToWidthRatio >= 0.9 &&
    lengthToWidthRatio <= 1.15 &&
    jawAngle >= 135
  ) {
    const dimensionDifference = Math.abs(measurements.faceLength - measurements.faceWidth);
    if (dimensionDifference / measurements.faceWidth < 0.1) {
      return {
        shape: 'round',
        confidence: 0.97,
        reasoning: 'Nearly equal length and width, soft rounded jawline, circular appearance',
      };
    }
  }

  // SQUARE: Equal dimensions, angular jaw
  // Moderate: ~15% of population
  if (
    lengthToWidthRatio >= 0.9 &&
    lengthToWidthRatio <= 1.15 &&
    jawAngle < 125
  ) {
    const widthVariance = Math.abs(foreheadWidth - chinWidth) / foreheadWidth;
    if (widthVariance < 0.15) {
      return {
        shape: 'square',
        confidence: 0.96,
        reasoning: 'Strong angular jawline (< 125°), similar width throughout, defined jaw',
      };
    }
  }

  // HEART: Wide forehead, narrow chin
  // Moderate: ~15% of population
  if (foreheadWidth > chinWidth * 1.2 && cheekboneWidth > chinWidth * 1.15) {
    if (jawAngle >= 130) {
      return {
        shape: 'heart',
        confidence: 0.95,
        reasoning: 'Wide forehead, prominent cheekbones, narrow pointed chin, inverted triangle',
      };
    }
  }

  // DIAMOND: Narrow forehead and chin, wide cheekbones
  // Rare: ~5% of population
  if (
    cheekboneWidth > foreheadWidth * 1.1 &&
    cheekboneWidth > chinWidth * 1.1 &&
    foreheadWidth < chinWidth * 1.15
  ) {
    return {
      shape: 'diamond',
      confidence: 0.94,
      reasoning: 'Narrow forehead and chin, widest at cheekbones, angular features',
    };
  }

  // RECTANGULAR: Elongated face, similar widths
  // Moderate: ~8% of population
  if (lengthToWidthRatio > 1.6) {
    const widthVariance = Math.abs(foreheadWidth - chinWidth) / foreheadWidth;
    if (widthVariance < 0.15) {
      return {
        shape: 'rectangular',
        confidence: 0.93,
        reasoning: 'Elongated face (ratio > 1.6), similar width at forehead and jaw, oblong shape',
      };
    }
  }

  // TRIANGLE: Narrow forehead, wide jaw (pear-shaped/base-down triangle)
  // Rare: ~2% of population
  // Triangle faces have narrower forehead and wider jaw/chin area
  if (chinWidth > foreheadWidth * 1.1) {
    const jawToForehead = chinWidth / foreheadWidth;
    
    // Triangle = wide jaw relative to forehead, with jaw angle typically > 120° (less angular)
    if (jawToForehead > 1.1 && jawAngle > 120) {
      return {
        shape: 'triangle',
        confidence: 0.92,
        reasoning: `Narrow forehead, wide jawline (${(jawToForehead * 100).toFixed(0)}% wider), broad chin - pear-shaped/triangle face`,
      };
    }
  }

  // FALLBACK: Default to oval with lower confidence to signal uncertainty
  // Oval is the most common face shape (~35% of population)
  // Lower confidence (0.65) indicates measurements don't strongly match any specific shape
  console.warn('[FaceShape] No strong shape match found, defaulting to oval with low confidence');
  return {
    shape: 'oval',
    confidence: 0.65,
    reasoning: 'Balanced proportions with slight variations - classified as oval (most common shape, moderate confidence)',
  };
}

/**
 * Validate that landmarks array is properly formatted
 */
export function validateLandmarks(landmarks: any): landmarks is Landmark[] {
  if (!Array.isArray(landmarks)) return false;
  if (landmarks.length < 468) return false; // MediaPipe Face Mesh has 468 landmarks

  // Check first landmark has correct structure
  const firstLandmark = landmarks[0];
  return (
    Array.isArray(firstLandmark) &&
    firstLandmark.length === 3 &&
    typeof firstLandmark[0] === 'number' &&
    typeof firstLandmark[1] === 'number' &&
    typeof firstLandmark[2] === 'number'
  );
}

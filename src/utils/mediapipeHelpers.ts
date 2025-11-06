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
  // MediaPipe Face Mesh canonical landmark indices (468-point model)
  // Using optimal landmarks for face shape detection based on anthropometric standards
  
  // Forehead landmarks - using multiple points for robustness
  const FOREHEAD_TOP = 10;        // Top center of forehead
  const LEFT_FOREHEAD_1 = 21;     // Left temple area
  const LEFT_FOREHEAD_2 = 68;     // Mid left forehead
  const RIGHT_FOREHEAD_1 = 251;   // Right temple area  
  const RIGHT_FOREHEAD_2 = 298;   // Mid right forehead
  
  // Cheekbone landmarks (zygomatic arch - widest part of face)
  const LEFT_CHEEK_1 = 234;       // Left cheekbone prominence
  const LEFT_CHEEK_2 = 227;       // Secondary left cheek point
  const RIGHT_CHEEK_1 = 454;      // Right cheekbone prominence
  const RIGHT_CHEEK_2 = 447;      // Secondary right cheek point
  
  // Jaw landmarks (mandible angle)
  const LEFT_JAW = 172;           // Left gonion (jaw angle)
  const RIGHT_JAW = 397;          // Right gonion (jaw angle)
  
  // Chin landmarks (mental region)
  const CHIN_BOTTOM = 152;        // Menton (chin tip)
  const LEFT_CHIN = 169;          // Left chin area
  const RIGHT_CHIN = 399;         // Right chin area

  // Calculate face length (vertical measurement)
  const faceLength = calculateDistance(landmarks[FOREHEAD_TOP], landmarks[CHIN_BOTTOM]);

  // Calculate face width at cheekbones (horizontal measurement) - use averaged measurements
  const cheekWidth1 = calculateDistance(landmarks[LEFT_CHEEK_1], landmarks[RIGHT_CHEEK_1]);
  const cheekWidth2 = calculateDistance(landmarks[LEFT_CHEEK_2], landmarks[RIGHT_CHEEK_2]);
  const faceWidth = (cheekWidth1 + cheekWidth2) / 2; // Average for robustness
  const cheekboneWidth = faceWidth;

  // Calculate forehead width - use averaged measurements
  const foreheadWidth1 = calculateDistance(landmarks[LEFT_FOREHEAD_1], landmarks[RIGHT_FOREHEAD_1]);
  const foreheadWidth2 = calculateDistance(landmarks[LEFT_FOREHEAD_2], landmarks[RIGHT_FOREHEAD_2]);
  const foreheadWidth = (foreheadWidth1 + foreheadWidth2) / 2; // Average for robustness

  // Calculate chin width
  const chinWidth = calculateDistance(landmarks[LEFT_CHIN], landmarks[RIGHT_CHIN]);

  // Calculate length to width ratio
  const lengthToWidthRatio = faceLength / faceWidth;

  // Calculate jaw angle (gonial angle) - critical for face shape classification
  const jawAngle = calculateAngle(
    landmarks[LEFT_JAW],
    landmarks[CHIN_BOTTOM],
    landmarks[RIGHT_JAW]
  );

  // Log measurements for debugging
  console.log('[FaceShape] Measurements:', {
    faceLength: faceLength.toFixed(4),
    faceWidth: faceWidth.toFixed(4),
    lengthToWidthRatio: lengthToWidthRatio.toFixed(3),
    jawAngle: jawAngle.toFixed(1) + '°',
    foreheadWidth: foreheadWidth.toFixed(4),
    cheekboneWidth: cheekboneWidth.toFixed(4),
    chinWidth: chinWidth.toFixed(4),
    foreheadToCheekRatio: (foreheadWidth / cheekboneWidth).toFixed(3),
    chinToCheekRatio: (chinWidth / cheekboneWidth).toFixed(3),
  });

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
 * Improved algorithm based on MediaPipe Face Mesh best practices
 */
export function classifyFaceShape(
  measurements: FaceMeasurements
): { shape: FaceShapeType; confidence: number; reasoning: string } {
  const { lengthToWidthRatio, jawAngle, cheekboneWidth, foreheadWidth, chinWidth } =
    measurements;

  // Calculate helper ratios for classification
  const foreheadToCheek = foreheadWidth / cheekboneWidth;
  const chinToCheek = chinWidth / cheekboneWidth;
  const foreheadToChin = foreheadWidth / chinWidth;
  
  console.log('[FaceShape] Classification ratios:', {
    lengthToWidthRatio: lengthToWidthRatio.toFixed(3),
    jawAngle: jawAngle.toFixed(1) + '°',
    foreheadToCheek: foreheadToCheek.toFixed(3),
    chinToCheek: chinToCheek.toFixed(3),
    foreheadToChin: foreheadToChin.toFixed(3),
  });

  // Score system: Calculate match scores for each face shape
  // This prevents the issue of falling through to oval by default
  const scores: Record<FaceShapeType, { score: number; confidence: number; reasoning: string }> = {
    oval: { score: 0, confidence: 0, reasoning: '' },
    round: { score: 0, confidence: 0, reasoning: '' },
    square: { score: 0, confidence: 0, reasoning: '' },
    heart: { score: 0, confidence: 0, reasoning: '' },
    diamond: { score: 0, confidence: 0, reasoning: '' },
    rectangular: { score: 0, confidence: 0, reasoning: '' },
    triangle: { score: 0, confidence: 0, reasoning: '' },
  };

  // OVAL SCORE: Balanced proportions, harmonious features
  // Most common: ~35% of population
  // CRITICAL FIX: More restrictive scoring to prevent defaulting
  let ovalScore = 0;
  // Must have moderate length-to-width ratio (not too round, not too long)
  if (lengthToWidthRatio >= 1.35 && lengthToWidthRatio <= 1.65) ovalScore += 30;
  else if (lengthToWidthRatio < 1.2 || lengthToWidthRatio > 1.8) ovalScore -= 20; // Penalize extremes

  // Must have soft, rounded jawline (not angular like square)
  if (jawAngle >= 125 && jawAngle <= 150) ovalScore += 30;
  else if (jawAngle < 115) ovalScore -= 15; // Penalize very angular jaws

  // Face widths should be very similar (signature of oval)
  const widthVariance = Math.abs(cheekboneWidth - foreheadWidth) / cheekboneWidth;
  if (widthVariance < 0.15) ovalScore += 25;
  else if (widthVariance > 0.25) ovalScore -= 10; // Penalize significant width differences

  // Forehead should be slightly wider than chin for classic oval
  if (foreheadToCheek > 0.9 && foreheadToCheek < 1.1) ovalScore += 15;
  if (chinToCheek > 0.8 && chinToCheek < 1.0) ovalScore += 10;

  scores.oval = {
    score: ovalScore,
    confidence: ovalScore / 100,
    reasoning: `Balanced ratio (${lengthToWidthRatio.toFixed(2)}), soft jaw (${jawAngle.toFixed(0)}°), similar widths (${(widthVariance * 100).toFixed(0)}% variance)`,
  };

  // ROUND SCORE: Equal dimensions, soft contours
  // Common: ~20% of population
  let roundScore = 0;
  if (lengthToWidthRatio >= 0.85 && lengthToWidthRatio <= 1.3) roundScore += 30;
  if (jawAngle >= 125) roundScore += 25;
  const dimensionDifference = Math.abs(measurements.faceLength - measurements.faceWidth);
  if (dimensionDifference / measurements.faceWidth < 0.15) roundScore += 20;
  if (foreheadToCheek > 0.9 && foreheadToCheek < 1.1) roundScore += 15;
  if (chinToCheek > 0.9 && chinToCheek < 1.1) roundScore += 10;
  scores.round = {
    score: roundScore,
    confidence: roundScore / 100,
    reasoning: `Nearly equal length and width (ratio ${lengthToWidthRatio.toFixed(2)}), soft rounded jawline (${jawAngle.toFixed(0)}°), circular appearance`,
  };

  // SQUARE SCORE: Equal dimensions, angular jaw
  // Moderate: ~15% of population
  let squareScore = 0;
  if (lengthToWidthRatio >= 0.85 && lengthToWidthRatio <= 1.3) squareScore += 25;
  if (jawAngle < 125) squareScore += 30; // Strong angular jaw indicator
  const squareWidthVariance = Math.abs(foreheadWidth - chinWidth) / foreheadWidth;
  if (squareWidthVariance < 0.2) squareScore += 20;
  if (foreheadToCheek > 0.85 && foreheadToCheek < 1.15) squareScore += 15;
  if (chinToCheek > 0.85 && chinToCheek < 1.15) squareScore += 10;
  scores.square = {
    score: squareScore,
    confidence: squareScore / 100,
    reasoning: `Strong angular jawline (${jawAngle.toFixed(0)}°), similar width throughout, defined jaw structure`,
  };

  // HEART SCORE: Wide forehead, narrow chin (inverted triangle)
  // Moderate: ~15% of population
  let heartScore = 0;
  if (foreheadWidth > chinWidth * 1.1) heartScore += 30; // Forehead wider than chin
  if (cheekboneWidth > chinWidth * 1.05) heartScore += 15;
  if (jawAngle >= 120) heartScore += 20;
  if (foreheadToChin > 1.15) heartScore += 20;
  const taperingScore = foreheadWidth > chinWidth ? (foreheadWidth - chinWidth) / foreheadWidth : 0;
  if (taperingScore > 0.15) heartScore += 15;
  scores.heart = {
    score: heartScore,
    confidence: heartScore / 100,
    reasoning: `Wide forehead, prominent cheekbones, narrow pointed chin (forehead ${(foreheadToChin * 100 - 100).toFixed(0)}% wider), inverted triangle`,
  };

  // DIAMOND SCORE: Narrow forehead and chin, wide cheekbones
  // Rare: ~5% of population
  let diamondScore = 0;
  if (cheekboneWidth > foreheadWidth * 1.05) diamondScore += 25;
  if (cheekboneWidth > chinWidth * 1.05) diamondScore += 25;
  const foreheadChinSimilarity = Math.abs(foreheadWidth - chinWidth) / cheekboneWidth;
  if (foreheadChinSimilarity < 0.15) diamondScore += 20;
  const cheekProminence = ((cheekboneWidth - foreheadWidth) + (cheekboneWidth - chinWidth)) / (2 * cheekboneWidth);
  if (cheekProminence > 0.1) diamondScore += 20;
  if (lengthToWidthRatio >= 1.2 && lengthToWidthRatio <= 1.6) diamondScore += 10;
  scores.diamond = {
    score: diamondScore,
    confidence: diamondScore / 100,
    reasoning: `Narrow forehead and chin, widest at cheekbones (${(cheekProminence * 100).toFixed(0)}% prominence), angular features`,
  };

  // RECTANGULAR SCORE: Elongated face, similar widths
  // Moderate: ~8% of population
  let rectangularScore = 0;
  if (lengthToWidthRatio > 1.5) rectangularScore += 35; // Key indicator
  const rectWidthVariance = Math.abs(foreheadWidth - chinWidth) / foreheadWidth;
  if (rectWidthVariance < 0.2) rectangularScore += 25;
  if (foreheadToCheek > 0.85 && foreheadToCheek < 1.15) rectangularScore += 20;
  if (chinToCheek > 0.85 && chinToCheek < 1.15) rectangularScore += 10;
  if (jawAngle >= 115 && jawAngle <= 140) rectangularScore += 10;
  scores.rectangular = {
    score: rectangularScore,
    confidence: rectangularScore / 100,
    reasoning: `Elongated face (ratio ${lengthToWidthRatio.toFixed(2)}), similar width at forehead and jaw, oblong shape`,
  };

  // TRIANGLE SCORE: Narrow forehead, wide jaw (pear-shaped/base-down triangle)
  // Rare: ~2% of population
  let triangleScore = 0;
  if (chinWidth > foreheadWidth * 1.05) triangleScore += 30;
  const jawToForehead = chinWidth / foreheadWidth;
  if (jawToForehead > 1.08) triangleScore += 25;
  if (jawAngle > 115) triangleScore += 20;
  if (cheekboneWidth < chinWidth * 1.05) triangleScore += 15;
  if (foreheadToChin < 0.95) triangleScore += 10;
  scores.triangle = {
    score: triangleScore,
    confidence: triangleScore / 100,
    reasoning: `Narrow forehead, wide jawline (${((jawToForehead - 1) * 100).toFixed(0)}% wider), broad chin - pear-shaped/triangle face`,
  };

  // Find the best match based on scores
  // CRITICAL FIX: Initialize with null to prevent defaulting to 'oval'
  let bestShape: FaceShapeType | null = null;
  let bestScore = 0;
  let bestConfidence = 0;
  let bestReasoning = '';

  for (const [shape, data] of Object.entries(scores)) {
    console.log(`[FaceShape] Score for ${shape}: ${data.score} (confidence: ${(data.confidence * 100).toFixed(1)}%)`);
    if (data.score > bestScore) {
      bestShape = shape as FaceShapeType;
      bestScore = data.score;
      bestConfidence = data.confidence;
      bestReasoning = data.reasoning;
    }
  }

  console.log('[FaceShape] All scores:', Object.entries(scores).map(([shape, data]) =>
    `${shape}: ${data.score}`
  ).join(', '));
  console.log('[FaceShape] Best match:', bestShape, 'with score', bestScore);

  // CRITICAL FIX: Reject detections with insufficient evidence
  // Don't accept 'oval' as a fallback - require explicit scoring
  if (!bestShape || bestScore < 30 || bestConfidence < 0.6) {
    console.warn('[FaceShape] Insufficient evidence for reliable detection:', {
      bestShape,
      bestScore,
      bestConfidence,
      allScores: Object.entries(scores).map(([shape, data]) => ({ shape, score: data.score }))
    });
    throw {
      code: 'INSUFFICIENT_EVIDENCE',
      message: `Face shape unclear (best: ${bestShape || 'none'}, score: ${bestScore}, confidence: ${(bestConfidence * 100).toFixed(0)}%). Please use a clearer, front-facing photo.`,
      fallbackRecommended: true,
    };
  }

  console.log('[FaceShape] Detection accepted:', {
    shape: bestShape,
    score: bestScore,
    confidence: (bestConfidence * 100).toFixed(1) + '%'
  });

  return {
    shape: bestShape,
    confidence: bestConfidence,
    reasoning: bestReasoning,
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

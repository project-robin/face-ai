/**
 * MediaPipe Helper Utilities
 * Geometric calculations for face shape classification and skin region analysis.
 */

import { FaceShapeType, FaceMeasurements, SkinRegion } from '../types/faceShape';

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
 * Calculate the area of a polygon defined by landmarks.
 * Uses the Shoelace formula on the 2D (x, y) coordinates.
 */
function calculatePolygonArea(landmarks: Landmark[]): number {
  let area = 0;
  const n = landmarks.length;
  for (let i = 0; i < n; i++) {
    const p1 = landmarks[i];
    const p2 = landmarks[(i + 1) % n];
    area += p1[0] * p2[1] - p2[0] * p1[1];
  }
  return Math.abs(area / 2);
}

/**
 * Extract and analyze key skin regions from facial landmarks.
 * Returns geometric properties of each region.
 */
export function extractSkinRegions(landmarks: Landmark[]): Record<string, SkinRegion> {
  // Landmark indices for defining skin regions.
  // These are approximate and define polygons for each area.
  const regions = {
    forehead: [10, 109, 69, 105, 107, 336, 334, 299, 338],
    leftCheek: [234, 123, 117, 118, 119, 120, 121, 128, 205],
    rightCheek: [454, 352, 346, 347, 348, 349, 350, 357, 425],
    nose: [1, 2, 98, 327, 240, 50, 280, 460],
    chin: [152, 176, 148, 152, 377, 400],
  };

  const extractedRegions: Record<string, SkinRegion> = {};

  for (const [name, indices] of Object.entries(regions)) {
    const regionLandmarks = indices.map(i => landmarks[i]);
    const area = calculatePolygonArea(regionLandmarks);
    
    // Find the center of the region (centroid)
    const centroid = regionLandmarks.reduce((acc, lm) => [acc[0] + lm[0], acc[1] + lm[1], acc[2] + lm[2]], [0, 0, 0]);
    centroid[0] /= regionLandmarks.length;
    centroid[1] /= regionLandmarks.length;
    centroid[2] /= regionLandmarks.length;

    extractedRegions[name] = {
      name,
      area,
      centroid: centroid as Landmark,
      landmarkIndices: indices,
    };
  }

  console.log('[SkinRegions] Extracted regions:', extractedRegions);
  return extractedRegions;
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
  // MediaPipe Face Mesh canonical landmark indices (478-point model with attention)
  // Using refined landmarks for more robust measurements.

  // Face contour and orientation (for future pose estimation)
  // const PITCH_YAW_ROLL_TOP = 10;
  // const PITCH_YAW_ROLL_BOTTOM = 152;
  // const PITCH_YAW_ROLL_LEFT = 234;
  // const PITCH_YAW_ROLL_RIGHT = 454;

  // Forehead (trichion to glabella)
  const FOREHEAD_TOP = 10;
  const FOREHEAD_LEFT_TEMPLE = 21;
  const FOREHEAD_RIGHT_TEMPLE = 251;
  // const FOREHEAD_LEFT_MID = 68;
  // const FOREHEAD_RIGHT_MID = 298;

  // Cheekbones (zygomatic arch)
  const CHEEKBONE_LEFT_OUTER = 234;
  const CHEEKBONE_RIGHT_OUTER = 454;
  // const CHEEKBONE_LEFT_MID = 123;
  // const CHEEKBONE_RIGHT_MID = 352;

  // Jawline (gonion to menton)
  const JAW_LEFT_GONION = 172;
  const JAW_RIGHT_GONION = 397;
  // const JAW_LEFT_MID = 147;
  // const JAW_RIGHT_MID = 376;

  // Chin (menton)
  const CHIN_BOTTOM = 152;
  const CHIN_LEFT = 205;
  const CHIN_RIGHT = 425;

  // --- Head Pose Normalization (Simple Roll Correction) ---
  // Estimate roll by the angle of the line between outer cheekbones
  const rollRadians = Math.atan2(
    landmarks[CHEEKBONE_RIGHT_OUTER][1] - landmarks[CHEEKBONE_LEFT_OUTER][1],
    landmarks[CHEEKBONE_RIGHT_OUTER][0] - landmarks[CHEEKBONE_LEFT_OUTER][0]
  );
  const cosRoll = Math.cos(-rollRadians);
  const sinRoll = Math.sin(-rollRadians);

  const normalizedLandmarks = landmarks.map(lm => {
    const [x, y, z] = lm;
    const rotatedX = x * cosRoll - y * sinRoll;
    const rotatedY = x * sinRoll + y * cosRoll;
    return [rotatedX, rotatedY, z] as Landmark;
  });
  // --- End Normalization ---


  // Calculate face length (vertical measurement)
  const faceLength = calculateDistance(normalizedLandmarks[FOREHEAD_TOP], normalizedLandmarks[CHIN_BOTTOM]);

  // Calculate cheekbone width (widest part of the face)
  const cheekboneWidth = calculateDistance(normalizedLandmarks[CHEEKBONE_LEFT_OUTER], normalizedLandmarks[CHEEKBONE_RIGHT_OUTER]);

  // Calculate forehead width
  const foreheadWidth = calculateDistance(normalizedLandmarks[FOREHEAD_LEFT_TEMPLE], normalizedLandmarks[FOREHEAD_RIGHT_TEMPLE]);

  // Calculate jawline width
  const jawlineWidth = calculateDistance(normalizedLandmarks[JAW_LEFT_GONION], normalizedLandmarks[JAW_RIGHT_GONION]);

  // Calculate chin width
  const chinWidth = calculateDistance(normalizedLandmarks[CHIN_LEFT], normalizedLandmarks[CHIN_RIGHT]);

  // Calculate length to width ratio
  const lengthToWidthRatio = faceLength / cheekboneWidth;

  // Calculate jaw angle (gonial angle)
  const jawAngle = calculateAngle(
    normalizedLandmarks[JAW_LEFT_GONION],
    normalizedLandmarks[CHIN_BOTTOM],
    normalizedLandmarks[JAW_RIGHT_GONION]
  );

  // NEW: Jawline-to-Cheekbone Ratio
  const jawlineToCheekRatio = jawlineWidth / cheekboneWidth;

  // NEW: Extract skin region data
  const skinRegions = extractSkinRegions(normalizedLandmarks);


  // Log measurements for debugging
  console.log('[FaceShape] Measurements:', {
    faceLength: faceLength.toFixed(4),
    cheekboneWidth: cheekboneWidth.toFixed(4),
    foreheadWidth: foreheadWidth.toFixed(4),
    jawlineWidth: jawlineWidth.toFixed(4),
    chinWidth: chinWidth.toFixed(4),
    lengthToWidthRatio: lengthToWidthRatio.toFixed(3),
    jawAngle: jawAngle.toFixed(1) + '°',
    jawlineToCheekRatio: jawlineToCheekRatio.toFixed(3),
    rollCorrection: (rollRadians * 180 / Math.PI).toFixed(1) + '°',
  });

  return {
    faceLength,
    faceWidth: cheekboneWidth, // Use cheekboneWidth as the primary face width
    lengthToWidthRatio,
    jawAngle,
    cheekboneWidth,
    foreheadWidth,
    chinWidth,
    jawlineWidth, // Pass new measurement
    jawlineToCheekRatio, // Pass new ratio
    skinRegions, // Pass new skin region data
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
  const {
    lengthToWidthRatio,
    jawAngle,
    cheekboneWidth,
    foreheadWidth,
    chinWidth,
    jawlineWidth = 0,
    jawlineToCheekRatio = 0
  } = measurements;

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
    jawlineToCheekRatio: jawlineToCheekRatio.toFixed(3),
  });

  // Score system: Calculate match scores for each face shape
  const scores: Record<FaceShapeType, { score: number; confidence: number; reasoning: string }> = {
    oval: { score: 0, confidence: 0, reasoning: '' },
    round: { score: 0, confidence: 0, reasoning: '' },
    square: { score: 0, confidence: 0, reasoning: '' },
    heart: { score: 0, confidence: 0, reasoning: '' },
    diamond: { score: 0, confidence: 0, reasoning: '' },
    rectangular: { score: 0, confidence: 0, reasoning: '' },
    triangle: { score: 0, confidence: 0, reasoning: '' },
  };

  // --- Scoring Logic ---

  // OVAL: Balanced, gently curved, length > width
  let ovalScore = 0;
  if (lengthToWidthRatio > 1.3 && lengthToWidthRatio < 1.7) ovalScore += 35;
  if (jawAngle > 120 && jawAngle < 150) ovalScore += 30;
  if (foreheadToCheek > 0.85 && foreheadToCheek < 1.05) ovalScore += 20;
  if (jawlineToCheekRatio < 0.95) ovalScore += 15;
  scores.oval = {
    score: ovalScore,
    confidence: ovalScore / 100,
    reasoning: `Balanced length-to-width ratio (${lengthToWidthRatio.toFixed(2)}), soft jaw (${jawAngle.toFixed(0)}°), forehead slightly narrower than cheeks.`,
  };

  // ROUND: Equal length and width, soft, full cheeks
  let roundScore = 0;
  if (lengthToWidthRatio > 0.9 && lengthToWidthRatio < 1.2) roundScore += 40;
  if (jawAngle > 130) roundScore += 30;
  if (foreheadToCheek > 0.9) roundScore += 15;
  if (jawlineToCheekRatio > 0.9) roundScore += 15;
  scores.round = {
    score: roundScore,
    confidence: roundScore / 100,
    reasoning: `Nearly equal length and width (ratio ${lengthToWidthRatio.toFixed(2)}), soft and wide jawline (${jawAngle.toFixed(0)}°).`,
  };

  // SQUARE: Equal dimensions, strong, angular jaw
  let squareScore = 0;
  if (lengthToWidthRatio > 0.9 && lengthToWidthRatio < 1.2) squareScore += 30;
  if (jawAngle < 120) squareScore += 40; // Key indicator
  if (jawlineToCheekRatio > 0.95) squareScore += 30; // Strong jawline
  scores.square = {
    score: squareScore,
    confidence: squareScore / 100,
    reasoning: `Strong, angular jaw (${jawAngle.toFixed(0)}°), similar width from cheeks to jaw (jaw/cheek ratio ${jawlineToCheekRatio.toFixed(2)}).`,
  };

  // RECTANGULAR (OBLONG): Long face, square-like jaw
  let rectangularScore = 0;
  if (lengthToWidthRatio > 1.6) rectangularScore += 40; // Key indicator
  if (jawAngle < 125) rectangularScore += 30;
  if (jawlineToCheekRatio > 0.9) rectangularScore += 30;
  scores.rectangular = {
    score: rectangularScore,
    confidence: rectangularScore / 100,
    reasoning: `Face is noticeably long (ratio ${lengthToWidthRatio.toFixed(2)}) with a strong jawline structure.`,
  };

  // HEART: Wide forehead, narrow chin
  let heartScore = 0;
  if (foreheadToCheek > 1.0) heartScore += 30;
  if (chinToCheek < 0.8) heartScore += 30;
  if (foreheadToChin > 1.2) heartScore += 25;
  if (jawAngle > 115) heartScore += 15;
  scores.heart = {
    score: heartScore,
    confidence: heartScore / 100,
    reasoning: `Forehead is wider than cheeks (ratio ${foreheadToCheek.toFixed(2)}), chin is narrow (ratio ${chinToCheek.toFixed(2)}).`,
  };

  // TRIANGLE: Narrow forehead, wide jawline
  let triangleScore = 0;
  if (jawlineToCheekRatio > 1.0) triangleScore += 35;
  if (foreheadToCheek < 0.9) triangleScore += 35;
  if (jawlineWidth > foreheadWidth) triangleScore += 30;
  scores.triangle = {
    score: triangleScore,
    confidence: triangleScore / 100,
    reasoning: `Jawline is the widest part of the face (jaw/cheek ratio ${jawlineToCheekRatio.toFixed(2)}), forehead is narrow.`,
  };

  // DIAMOND: Widest at cheekbones, narrow forehead and chin
  let diamondScore = 0;
  if (cheekboneWidth > foreheadWidth && cheekboneWidth > jawlineWidth) diamondScore += 40;
  if (foreheadToCheek < 0.95 && jawlineToCheekRatio < 0.95) diamondScore += 30;
  if (chinToCheek < 0.85) diamondScore += 15;
  if (lengthToWidthRatio > 1.1) diamondScore += 15;
  scores.diamond = {
    score: diamondScore,
    confidence: diamondScore / 100,
    reasoning: `Widest at the cheekbones, with a narrower forehead and jawline.`,
  };


  // Find the best match based on scores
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

  // Confidence threshold
  if (!bestShape || bestScore < 40 || bestConfidence < 0.7) {
    console.warn('[FaceShape] Insufficient evidence for reliable detection:', {
      bestShape,
      bestScore,
      bestConfidence,
    });
    throw {
      code: 'INSUFFICIENT_EVIDENCE',
      message: `Face shape is unclear (best guess: ${bestShape || 'none'}). Please use a clearer, front-facing photo.`,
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
  // The new mediapipe model has 478 landmarks
  if (landmarks.length < 478) return false;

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

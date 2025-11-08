/**
 * Zod Schemas for Facial Analysis
 * Matches TypeScript interfaces in src/services/geminiService.ts
 */

import { z } from 'zod';

/**
 * Feature Analysis Schema
 * Represents individual facial feature measurements
 */
export const FeatureAnalysisSchema = z.object({
  name: z.string().describe('Name of the facial feature being analyzed'),
  score: z.number().min(0).max(100).describe('Score from 0-100 for this feature'),
  z: z.number().describe('Z-score representing standard deviations from population mean'),
  measured: z.string().describe('What was measured about this feature'),
  goldilocks: z.string().describe('The ideal/optimal state for this feature'),
  harmony: z.string().describe('How this feature interacts with other facial features'),
  leverage: z.string().describe('Actionable advice for improving this feature')
});

/**
 * Top Action Schema
 * Represents recommended improvement actions
 */
export const TopActionSchema = z.object({
  action: z.string().describe('Description of the recommended action'),
  impact: z.number().min(0).max(20).describe('Expected improvement in points (0-20)')
});

/**
 * Analysis Result Schema
 * Complete facial analysis output structure
 */
export const AnalysisResultSchema = z.object({
  abs: z.number().min(0).max(100).describe('Absolute Beauty Score (current presentation, 0-100 scale)'),
  percentile: z.number().min(0).max(100).describe('Population percentile corresponding to abs score'),
  shortTerm: z.number().min(0).max(100).describe('Achievable score in 3-6 months with grooming/styling'),
  longTerm: z.number().min(0).max(100).describe('Achievable score in 6-12+ months with full looksmaxing'),
  sexualAppeal: z.number().min(0).max(100).describe('Sexual dimorphism and attraction markers score'),
  weakLink: z.string().describe('Feature with lowest score and biggest negative impact'),
  weakLinkScore: z.number().min(0).max(100).describe('Score of the weak link feature'),
  features: z.array(FeatureAnalysisSchema).min(6).max(8).describe('Array of 6-8 key facial features analyzed'),
  topActions: z.array(TopActionSchema).min(3).max(5).describe('Top 3-5 recommended improvement actions'),
  shortTermTweaks: z.array(z.string()).min(3).max(7).describe('Quick wins achievable in 3-6 months'),
  longTermTweaks: z.array(z.string()).min(3).max(7).describe('Long-term improvements for 6-12+ months'),
  citations: z.array(z.string()).min(3).max(10).describe('Scientific citations and research references'),
  uncertainty: z.string().describe('Uncertainty disclaimer about 2D photo limitations'),
  recommendationSummaryXml: z.string().min(1).describe('XML summary of prioritized actions and personalized recommendations for prompt conditioning')
});

/**
 * Quality Check Result Schema
 * Image quality validation output
 */
export const QualityCheckIssueSchema = z.object({
  type: z.string().describe('Short category label for the issue (e.g., lighting, framing, blur)'),
  severity: z.enum(['warning', 'critical']).describe('Severity level of the issue'),
  message: z.string().describe('Human-readable explanation of the issue')
});

export const QualityCheckResultSchema = z.object({
  valid: z.boolean().describe('Whether the image meets quality requirements'),
  severity: z.enum(['pass', 'warn', 'fail']).describe('Overall quality status'),
  confidence: z.number().min(0).max(1).optional().describe('Confidence in the quality assessment'),
  reason: z.string().optional().describe('Primary explanation, especially when invalid'),
  issues: z.array(QualityCheckIssueSchema).optional().describe('Detailed list of quality concerns')
});

/**
 * Image Transformation Result Schema
 * AI-generated image transformation output
 */
export const TransformationResultSchema = z.object({
  transformedImageUrl: z.string().describe('URL or base64 of the transformed image'),
  description: z.string().describe('Description of the transformation applied'),
  confidence: z.number().min(0).max(100).describe('Confidence score of the transformation')
});

/**
 * Aging Forecast Schema
 * Projected facial changes over time
 */
export const AgingForecastSchema = z.object({
  projected_score: z.number().min(0).max(10).describe('Projected aesthetic score after time period'),
  improvements_applied: z.array(z.string()).describe('List of improvements applied in projection'),
  habit_correlation: z.record(z.number()).describe('Correlation between habits and improvements')
});

/**
 * Habit Impact Schema
 * Impact of habit changes on facial metrics
 */
export const HabitImpactSchema = z.object({
  score_delta: z.number().describe('Change in score from habit modifications'),
  affected_metrics: z.array(z.string()).describe('Facial metrics affected by habit changes'),
  timeline_acceleration: z.number().describe('Acceleration factor for improvement timeline')
});

/**
 * Product Recommendation Schema
 * Product matching for facial analysis
 */
export const ProductRecommendationSchema = z.object({
  product_id: z.string().describe('Unique identifier of the recommended product'),
  harmony_match_score: z.number().min(0).max(100).describe('How well product matches analysis needs'),
  reason: z.string().describe('Explanation for why this product is recommended')
});

/**
 * Content Moderation Schema
 * AI moderation check for community posts
 */
export const ModerationResultSchema = z.object({
  score: z.number().min(0).max(1).describe('Appropriateness score (0=inappropriate, 1=appropriate)'),
  flagged: z.boolean().describe('Whether content should be flagged'),
  reason: z.string().describe('Reason for flagging or approval')
});

/**
 * Aging Forecast Full Schema
 * Complete aging projection with risk factors
 */
export const AgingForecastFullSchema = z.object({
  baseline_metrics: z.record(z.number()).describe('Current facial metrics as baseline'),
  projected_metrics: z.record(z.number()).describe('Projected metrics after aging period'),
  risk_factors: z.array(z.string()).describe('Factors that may accelerate aging'),
  prevention_plan: z.array(z.string()).describe('Recommended prevention strategies')
});

/**
 * Demographic Detection Schema
 * Structured output for automated ethnicity and skin type inference
 * NOTE: faceShape now optional - primarily detected by MediaPipe, AI as fallback
 */
export const DemographicDetectionSchema = z.object({
  ethnicity: z.enum([
    'caucasian', 'african', 'east-asian', 'south-asian', 'hispanic', 
    'middle-eastern', 'mixed', 'other'
  ]).nullable().describe('Predicted ethnic background using controlled vocabulary'),
  ethnicityConfidence: z.number().min(0).max(1).nullable().describe('Confidence score for ethnicity prediction (0-1)'),
  skinType: z.enum([
    'oily', 'dry', 'combination', 'normal', 'sensitive'
  ]).nullable().describe('Predicted skin type based on pore visibility and texture'),
  skinTypeConfidence: z.number().min(0).max(1).nullable().describe('Confidence score for skin type prediction (0-1)'),
  fitzpatrickType: z.enum([
    'i', 'ii', 'iii', 'iv', 'v', 'vi'
  ]).nullable().describe('Fitzpatrick phototype classification (i-vi)'),
  faceShape: z.enum([
    'oval', 'round', 'square', 'heart', 'diamond', 'rectangular', 'triangle'
  ]).nullable().optional().describe('OPTIONAL: Face shape (primarily from MediaPipe, AI as fallback)'),
  faceShapeConfidence: z.number().min(0).max(1).nullable().optional().describe('Confidence score for face shape prediction (0-1)'),
  faceShapeMeasurements: z.object({
    lengthToWidthRatio: z.number().nullable(),
    jawAngle: z.number().nullable(),
    reasoning: z.string()
  }).optional().describe('OPTIONAL: Geometric measurements if detected by MediaPipe'),
  hairType: z.enum([
    'straight', 'wavy', 'curly', 'coily', 'shaved', 'bald', 'covered'
  ]).nullable().describe('Predicted hair type based on curl pattern and texture'),
  hairTypeConfidence: z.number().min(0).max(1).nullable().describe('Confidence score for hair type prediction (0-1)'),
  explanation: z.string().optional().describe('Brief explanation of the AI inference for transparency'),
  reviewRecommended: z.boolean().optional().default(false).describe('Whether manual review is recommended due to uncertainty')
});

/**
 * PROJECT PHOENIX: Signature Analysis Schema
 * Celebratory facial analysis for Glow
 */

export const SignatureTraitSchema = z.object({
  feature: z.string().describe('Feature name (e.g., "Eyes", "Jawline")'),
  description: z.string().describe('Detailed, celebratory description of the feature'),
  vibe: z.string().describe('Fashion/style vibe (e.g., "90s supermodel energy")'),
  rarity: z.enum(['common', 'unique', 'rare']).describe('How unique this feature is'),
  celebMatches: z.array(z.string()).describe('Celebrity comparisons (2-3 names)'),
  styleImpact: z.string().describe('How this feature should impact styling choices')
});

export const ColorSchema = z.object({
  name: z.string().describe('Color name'),
  hex: z.string().regex(/^#[0-9A-F]{6}$/i).describe('Hex color code'),
  category: z.string().describe('Color category (warm, cool, neutral)')
});

export const ColorPaletteSchema = z.object({
  skinUndertone: z.enum(['warm', 'cool', 'neutral']).describe('Skin undertone type'),
  seasonalPalette: z.enum(['spring', 'summer', 'autumn', 'winter']).describe('Seasonal color palette'),
  bestColors: z.array(ColorSchema).describe('6-8 colors that work best'),
  avoidColors: z.array(ColorSchema).describe('3-4 colors to avoid'),
  metallics: z.enum(['gold', 'silver', 'both']).describe('Which metallics work best')
});

export const EnhancementActionSchema = z.object({
  action: z.string().describe('Specific actionable step'),
  impact: z.enum(['subtle', 'moderate', 'significant']).describe('Expected impact level'),
  timeframe: z.string().describe('Timeline to see results')
});

export const EnhancementSchema = z.object({
  area: z.string().describe('Feature area to enhance'),
  currentState: z.string().describe('Current state without judgment'),
  opportunity: z.string().describe('Opportunity for enhancement'),
  actions: z.array(EnhancementActionSchema).describe('Steps to unlock potential'),
  expectedImpact: z.enum(['subtle', 'moderate', 'significant']).describe('Overall impact'),
  timeframe: z.string().describe('Overall timeframe')
});

export const StyleRecommendationsSchema = z.object({
  hairstyles: z.array(z.object({
    name: z.string(),
    reason: z.string()
  })).describe('Recommended hairstyles'),
  grooming: z.array(z.string()).describe('Grooming tips'),
  clothingStyles: z.object({
    necklines: z.array(z.string()),
    patterns: z.array(z.string())
  }).describe('Clothing style recommendations'),
  accessories: z.array(z.object({
    type: z.string(),
    recommendation: z.string(),
    icon: z.string()
  })).describe('Accessory recommendations')
});

export const SignatureAnalysisSchema = z.object({
  signatureTraits: z.array(SignatureTraitSchema).min(3).max(5).describe('3-5 standout features'),
  aestheticArchetype: z.string().describe('Style archetype (e.g., "Classic Elegance")'),
  archetypeDescription: z.string().describe('Description of the archetype'),
  colorPalette: ColorPaletteSchema.describe('Personal color palette analysis'),
  enhancementOpportunities: z.array(EnhancementSchema).describe('Opportunities to unlock potential'),
  styleRecommendations: StyleRecommendationsSchema.describe('Fashion and grooming guidance'),
  celebInspirations: z.array(z.string()).describe('Celebrity style inspirations'),
  confidenceBoost: z.string().describe('Personalized affirmation message'),
  faceShape: z.string().optional().nullable().describe('Face shape classification (populated from MediaPipe when available)')
});

/**
 * Combined Analysis Schema
 * Returns BOTH Legacy (clinical) and Signature (celebratory) analysis
 * Solves data structure mismatch - ensures InteractiveDashboard gets features/topActions
 */
export const CombinedAnalysisSchema = z.object({
  legacy: AnalysisResultSchema.describe('Clinical analysis with scores, features, and topActions'),
  signature: SignatureAnalysisSchema.describe('Celebratory style analysis with archetype and recommendations')
});


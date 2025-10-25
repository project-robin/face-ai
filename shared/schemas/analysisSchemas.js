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
  uncertainty: z.string().describe('Uncertainty disclaimer about 2D photo limitations')
});

/**
 * Quality Check Result Schema
 * Image quality validation output
 */
export const QualityCheckResultSchema = z.object({
  valid: z.boolean().describe('Whether the image meets quality requirements'),
  reason: z.string().optional().describe('Explanation if image is invalid')
});


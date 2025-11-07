/**
 * PROJECT PHOENIX: TypeScript interfaces for signature analysis
 * Celebratory facial analysis data structures
 */

export interface SignatureTrait {
  feature: string;
  description: string;
  vibe: string;
  rarity: 'common' | 'unique' | 'rare';
  celebMatches: string[];
  styleImpact: string;
}

export interface Color {
  name: string;
  hex: string;
  category: string;
}

export interface ColorPalette {
  skinUndertone: 'warm' | 'cool' | 'neutral';
  seasonalPalette: 'spring' | 'summer' | 'autumn' | 'winter';
  bestColors: Color[];
  avoidColors: Color[];
  metallics: 'gold' | 'silver' | 'both';
}

export interface EnhancementAction {
  action: string;
  impact: 'subtle' | 'moderate' | 'significant';
  timeframe: string;
}

export interface Enhancement {
  area: string;
  currentState: string;
  opportunity: string;
  actions: EnhancementAction[];
  expectedImpact: 'subtle' | 'moderate' | 'significant';
  timeframe: string;
}

export interface StyleRecommendations {
  hairstyles: Array<{
    name: string;
    reason: string;
  }>;
  grooming: string[];
  clothingStyles: {
    necklines: string[];
    patterns: string[];
  };
  accessories: Array<{
    type: string;
    recommendation: string;
    icon: string;
  }>;
}

export interface SignatureAnalysis {
  signatureTraits: SignatureTrait[];
  aestheticArchetype: string;
  archetypeDescription: string;
  colorPalette: ColorPalette;
  enhancementOpportunities: Enhancement[];
  styleRecommendations: StyleRecommendations;
  celebInspirations: string[];
  confidenceBoost: string;
  // Optional face shape from MediaPipe detection
  // This is populated when saving reports to ensure StyleIntelligenceHeader can display face shape
  faceShape?: string | null;
}

// Legacy AnalysisResult for backwards compatibility during transition
export interface LegacyAnalysisResult {
  abs: number;
  percentile: number;
  shortTerm: number;
  longTerm: number;
  sexualAppeal: number;
  weakLink: string;
  weakLinkScore: number;
  features: any[];
  topActions: any[];
  shortTermTweaks: string[];
  longTermTweaks: string[];
  citations: string[];
  uncertainty: string;
  recommendationSummaryXml: string;
}

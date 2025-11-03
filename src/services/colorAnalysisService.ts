/**
 * PROJECT PHOENIX: Color Analysis Service
 * Seasonal color palette analysis based on skin undertone
 */

export interface ColorAnalysisResult {
  skinUndertone: 'warm' | 'cool' | 'neutral';
  seasonalPalette: 'spring' | 'summer' | 'autumn' | 'winter';
  bestColors: Color[];
  avoidColors: Color[];
  metallics: 'gold' | 'silver' | 'both';
  explanation: string;
}

interface Color {
  name: string;
  hex: string;
  category: string;
}

// Seasonal Color Palettes (based on color theory)
const COLOR_PALETTES = {
  spring: {
    undertone: 'warm',
    bestColors: [
      { name: 'Coral', hex: '#FF7F50', category: 'Tops' },
      { name: 'Peach', hex: '#FFDAB9', category: 'Tops' },
      { name: 'Light Teal', hex: '#20B2AA', category: 'Tops' },
      { name: 'Warm Beige', hex: '#D2B48C', category: 'Bottoms' },
      { name: 'Golden Yellow', hex: '#FFD700', category: 'Accessories' },
      { name: 'Salmon Pink', hex: '#FA8072', category: 'Makeup' }
    ],
    avoidColors: [
      { name: 'Pure Black', hex: '#000000', category: 'All' },
      { name: 'Cool Grey', hex: '#808080', category: 'All' },
      { name: 'Navy Blue', hex: '#000080', category: 'Tops' }
    ],
    metallics: 'gold' as const
  },
  summer: {
    undertone: 'cool',
    bestColors: [
      { name: 'Soft Pink', hex: '#FFB6C1', category: 'Tops' },
      { name: 'Lavender', hex: '#E6E6FA', category: 'Tops' },
      { name: 'Sky Blue', hex: '#87CEEB', category: 'Tops' },
      { name: 'Rose Brown', hex: '#BC8F8F', category: 'Bottoms' },
      { name: 'Dusty Purple', hex: '#9370DB', category: 'Accessories' },
      { name: 'Mauve', hex: '#E0B0FF', category: 'Makeup' }
    ],
    avoidColors: [
      { name: 'Orange', hex: '#FFA500', category: 'All' },
      { name: 'Bright Yellow', hex: '#FFFF00', category: 'All' },
      { name: 'Warm Brown', hex: '#8B4513', category: 'Bottoms' }
    ],
    metallics: 'silver' as const
  },
  autumn: {
    undertone: 'warm',
    bestColors: [
      { name: 'Rust', hex: '#B7410E', category: 'Tops' },
      { name: 'Olive Green', hex: '#808000', category: 'Tops' },
      { name: 'Burnt Orange', hex: '#CC5500', category: 'Tops' },
      { name: 'Camel', hex: '#C19A6B', category: 'Bottoms' },
      { name: 'Terracotta', hex: '#E2725B', category: 'Accessories' },
      { name: 'Bronze', hex: '#CD7F32', category: 'Makeup' }
    ],
    avoidColors: [
      { name: 'Bright White', hex: '#FFFFFF', category: 'All' },
      { name: 'Pastel Pink', hex: '#FFB6C1', category: 'All' },
      { name: 'Cool Blue', hex: '#0000FF', category: 'Tops' }
    ],
    metallics: 'gold' as const
  },
  winter: {
    undertone: 'cool',
    bestColors: [
      { name: 'True Black', hex: '#000000', category: 'Tops' },
      { name: 'Pure White', hex: '#FFFFFF', category: 'Tops' },
      { name: 'Royal Blue', hex: '#4169E1', category: 'Tops' },
      { name: 'Charcoal', hex: '#36454F', category: 'Bottoms' },
      { name: 'Emerald', hex: '#50C878', category: 'Accessories' },
      { name: 'Ruby Red', hex: '#E0115F', category: 'Makeup' }
    ],
    avoidColors: [
      { name: 'Orange', hex: '#FFA500', category: 'All' },
      { name: 'Beige', hex: '#F5F5DC', category: 'All' },
      { name: 'Warm Browns', hex: '#8B4513', category: 'Bottoms' }
    ],
    metallics: 'silver' as const
  }
};

export async function analyzeColorPalette(
  skinAnalysisData: any
): Promise<ColorAnalysisResult> {
  // Extract skin tone information from Gemini analysis
  // In reality, this would be part of your main Gemini prompt

  const { skinUndertone, seasonalPalette } = determinePalette(skinAnalysisData);
  const paletteData = COLOR_PALETTES[seasonalPalette];

  return {
    skinUndertone,
    seasonalPalette,
    bestColors: paletteData.bestColors,
    avoidColors: paletteData.avoidColors,
    metallics: paletteData.metallics,
    explanation: generateExplanation(skinUndertone, seasonalPalette)
  };
}

function determinePalette(skinData: any): {
  skinUndertone: 'warm' | 'cool' | 'neutral';
  seasonalPalette: 'spring' | 'summer' | 'autumn' | 'winter';
} {
  // This logic would be enhanced by Gemini's analysis
  // For now, placeholder logic

  // You'd integrate this into your main Gemini prompt:
  // "Analyze skin undertone (warm/cool/neutral) based on visible skin tone"

  return {
    skinUndertone: 'warm',
    seasonalPalette: 'autumn'
  };
}

function generateExplanation(undertone: string, palette: string): string {
  const explanations = {
    spring: "Your warm, bright skin tone glows in fresh, vibrant colors like coral and peach.",
    summer: "Your cool undertones shine in soft, muted colors like lavender and dusty rose.",
    autumn: "Your rich, warm complexion is perfect for earthy tones like rust and olive.",
    winter: "Your cool, high-contrast coloring looks stunning in bold, pure colors like black and royal blue."
  };

  return explanations[palette as keyof typeof explanations];
}

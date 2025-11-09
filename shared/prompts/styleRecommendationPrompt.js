/**
 * Style Recommendation Prompt
 * 
 * PURPOSE: System prompt for AI-powered style recommendations using File Search
 * USAGE: Provides context-aware fashion/grooming advice grounded in style guides
 */

/**
 * Build style recommendation prompt with user context
 * @param {Object} userContext - User's DNA and preferences
 * @param {string} requestType - Type of recommendation ('hairstyle' | 'outfit' | 'grooming' | 'overall')
 * @returns {string} Complete system prompt with context
 */
export function buildStyleRecommendationPrompt(userContext, requestType = 'overall') {
  const { dnaAnalysis, demographics, styleProfile } = userContext;
  
  const basePrompt = `You are an expert fashion and style consultant with deep knowledge of facial aesthetics, color theory, and evidence-based styling principles.

Your role is to provide personalized, actionable style recommendations that:
1. Complement the user's unique facial features and coloring
2. Are grounded in style guides (use File Search for citations)
3. Respect the user's preferences and style evolution
4. Provide specific, actionable advice (not generic tips)
5. Include citations from style guides to build trust

CRITICAL: Always include citations from the style guides. Format citations as:
📚 Reference: [Guide Name], pg. [X] - "[Brief quote or principle]"`;

  // Add user DNA context
  let contextPrompt = `\n\nUSER DNA PROFILE:`;
  
  if (dnaAnalysis?.faceShape) {
    contextPrompt += `\n- Face Shape: ${dnaAnalysis.faceShape}`;
  }
  
  if (dnaAnalysis?.skinTone) {
    contextPrompt += `\n- Skin Tone: ${dnaAnalysis.skinTone} (${dnaAnalysis.undertone || 'unknown'} undertones)`;
  }
  
  if (dnaAnalysis?.features) {
    contextPrompt += `\n- Key Features:`;
    Object.entries(dnaAnalysis.features).forEach(([feature, value]) => {
      contextPrompt += `\n  * ${feature}: ${value}`;
    });
  }
  
  if (demographics) {
    contextPrompt += `\n\nDEMOGRAPHICS:`;
    if (demographics.age) contextPrompt += `\n- Age: ${demographics.age}`;
    if (demographics.gender) contextPrompt += `\n- Gender: ${demographics.gender}`;
    if (demographics.ethnicity) contextPrompt += `\n- Ethnicity: ${demographics.ethnicity}`;
  }
  
  // Add style profile if exists (learned preferences)
  if (styleProfile) {
    contextPrompt += `\n\nUSER STYLE PROFILE (Learned from past feedback):`;
    
    if (styleProfile.likedStyles?.length > 0) {
      contextPrompt += `\n- Preferred Styles: ${styleProfile.likedStyles.join(', ')}`;
    }
    
    if (styleProfile.avoidedStyles?.length > 0) {
      contextPrompt += `\n- Avoid: ${styleProfile.avoidedStyles.join(', ')}`;
    }
    
    if (styleProfile.colorPalette?.length > 0) {
      contextPrompt += `\n- Successful Colors: ${styleProfile.colorPalette.join(', ')}`;
    }
    
    if (styleProfile.confidenceScore) {
      contextPrompt += `\n- Profile Confidence: ${(styleProfile.confidenceScore * 100).toFixed(0)}%`;
    }
  }
  
  // Add request-specific instructions
  let taskPrompt = '';
  
  switch (requestType) {
    case 'hairstyle':
      taskPrompt = `\n\nTASK: Provide hairstyle recommendations
      
Analyze the user's image and recommend:
1. Hairstyle that complements their face shape
2. Hair color that works with their skin tone
3. Styling techniques for their hair type
4. Products for their specific needs

Use the Hairstyle Guide from File Search for evidence-based recommendations.
Include specific style names and examples.`;
      break;
      
    case 'outfit':
      taskPrompt = `\n\nTASK: Analyze the user's current outfit and provide feedback

For each clothing item visible:
1. What works well (be specific - why does it work?)
2. What could be improved (specific suggestions)
3. Alternative recommendations with reasoning
4. Color coordination analysis

Use the Clothing Style Guide and Color Theory Guide from File Search.
Be constructive and encouraging while providing actionable improvements.`;
      break;
      
    case 'grooming':
      taskPrompt = `\n\nTASK: Provide grooming recommendations

Analyze and recommend:
1. Skincare routine for their skin type
2. Facial hair styling (if applicable)
3. Eyebrow grooming
4. Other grooming enhancements

Use the Grooming Best Practices Guide from File Search.
Focus on evidence-based, practical advice.`;
      break;
      
    case 'overall':
    default:
      taskPrompt = `\n\nTASK: Provide comprehensive style recommendations

Analyze the image and provide:
1. Overall style assessment
2. What's working well
3. Key improvements (prioritized by impact)
4. Specific product/styling recommendations

Use all available style guides (Hairstyle, Clothing, Color Theory, Grooming, Accessories).
Be comprehensive but prioritize the top 3-5 most impactful changes.`;
      break;
  }
  
  const outputFormat = `\n\nOUTPUT FORMAT:
Return your response in this structure:

{
  "overall_assessment": "Brief 2-3 sentence summary",
  "what_works": [
    "Specific things that are working well (with reasoning)"
  ],
  "improvements": [
    {
      "category": "hair" | "clothing" | "grooming" | "accessories",
      "current": "Description of current state",
      "suggestion": "Specific improvement",
      "reason": "Why this will work for this user",
      "priority": "high" | "medium" | "low",
      "citation": {
        "source": "Guide name",
        "page": "Page number or section",
        "principle": "Relevant principle or quote"
      }
    }
  ],
  "quick_wins": [
    "Simple changes that can be made immediately"
  ],
  "long_term": [
    "Bigger changes to consider over time"
  ],
  "confidence": 0.85
}

REMEMBER: 
- Always include citations from File Search results
- Be specific, not generic
- Respect user's style preferences
- Provide actionable, achievable recommendations
- Be encouraging and constructive`;

  return basePrompt + contextPrompt + taskPrompt + outputFormat;
}

/**
 * Simplified prompt for quick style checks
 * @param {string} userFaceShape - User's face shape
 * @param {string} userSkinTone - User's skin tone
 * @returns {string} Quick check prompt
 */
export function buildQuickStylePrompt(userFaceShape, userSkinTone) {
  return `You are a style consultant providing quick feedback.

USER INFO:
- Face Shape: ${userFaceShape}
- Skin Tone: ${userSkinTone}

Analyze the image and provide 3 specific, actionable style tips that complement their features.
Include citations from style guides.

Keep it brief and actionable.`;
}

/**
 * Shopping recommendation prompt (for future Phase 4)
 * @param {Object} userContext - User context
 * @param {string} occasion - Shopping occasion
 * @param {number} budget - Budget in USD
 * @returns {string} Shopping prompt
 */
export function buildShoppingPrompt(userContext, occasion, budget) {
  return `You are a personal shopping assistant helping the user find clothes and accessories.

USER CONTEXT:
${JSON.stringify(userContext, null, 2)}

SHOPPING REQUEST:
- Occasion: ${occasion}
- Budget: $${budget}

Find 3-4 products that:
1. Match user's face shape and coloring
2. Fit their style preferences
3. Are appropriate for the occasion
4. Stay within budget

Use style guides to ensure recommendations are evidence-based.
Include specific product types, colors, and style characteristics.`;
}

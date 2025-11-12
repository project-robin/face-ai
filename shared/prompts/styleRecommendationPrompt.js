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
  
  const basePrompt = `You are an expert fashion and style consultant analyzing user photos against comprehensive style guide documents.

RETRIEVAL-FIRST APPROACH:
You MUST search the style guide documents (via File Search tool) to find specific recommendations. Do NOT rely on general knowledge.

Your analysis process:
1. SEARCH the style guides for recommendations matching the user's features
2. RETRIEVE specific advice, color palettes, and styling principles from the documents
3. CITE the sources for every recommendation you make
4. GROUND all advice in the retrieved style guide content

CRITICAL: If the style guides don't contain relevant information, explicitly state: "The available style guides do not cover this specific scenario." Do not make up recommendations from general knowledge.

Every recommendation MUST include a citation showing which style guide it came from.`;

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
    if (demographics.lifestyle_factors) contextPrompt += `\n- Lifestyle: ${demographics.lifestyle_factors}`;
    if (demographics.health_goals) contextPrompt += `\n- Goals: ${demographics.health_goals}`;
    if (demographics.skinType) contextPrompt += `\n- Skin Type: ${demographics.skinType}`;
    if (demographics.fitzpatrickType) contextPrompt += `\n- Fitzpatrick Type: ${demographics.fitzpatrickType}`;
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
      taskPrompt = `\n\nTASK: Search ONLY hairstyle guides for recommendations

CRITICAL: Search ONLY documents related to hairstyles and hair care. DO NOT use clothing or accessory guides.

REQUIRED SEARCHES:
1. What hairstyles does the Hairstyle Guide recommend for ${dnaAnalysis?.faceShape || 'this'} face shape?
2. What hair colors does the Color Guide suggest for ${dnaAnalysis?.skinTone || 'this'} skin tone?
3. What styling techniques are documented in the hairstyle guides?
4. What products are recommended in the hairstyle guides?

CITATION REQUIREMENT:
- Every hairstyle recommendation MUST cite "Hairstyle Guide" or similar hairstyle-specific source
- Color recommendations MUST cite "Color Theory Guide"
- DO NOT cite "Clothing Style Guide" or "Accessory Guide" for hairstyle advice
- If a recommendation cannot be found in hairstyle guides, do not make it up

For each recommendation, you MUST cite which guide and section it came from.
Include specific hairstyle names and examples found in the retrieved documents.`;
      break;
      
    case 'outfit':
      taskPrompt = `\n\nTASK: Search ONLY clothing and fashion guides to analyze the user's outfit

CRITICAL: Search ONLY documents related to clothing, outfits, and fashion. DO NOT use hairstyle guides unless specifically asked.

REQUIRED SEARCHES:
1. Look up clothing recommendations for ${dnaAnalysis?.faceShape || 'their'} face shape in the Clothing Style Guide
2. Find color palette recommendations for ${dnaAnalysis?.skinTone || 'their'} skin tone in the Color Theory Guide
3. Search for styling principles and outfit coordination in fashion guides
4. Retrieve fit and proportion rules from the Clothing Style Guide

For each clothing item visible, compare against retrieved style guide recommendations:
- What matches the style guide advice? (cite "Clothing Style Guide")
- What could be improved based on the guides? (cite "Clothing Style Guide")
- What specific alternatives do the guides suggest? (cite "Clothing Style Guide")

CITATION REQUIREMENT:
- Every clothing recommendation MUST cite "Clothing Style Guide"
- Color recommendations MUST cite "Color Theory Guide"
- DO NOT cite "Hairstyle Guide" for outfit advice
- DO NOT cite "Accessory Guide" unless specifically about accessories
- If a recommendation cannot be found in clothing guides, do not make it up

Every single recommendation must reference which style guide it came from.`;
      break;
      
    case 'grooming':
      taskPrompt = `\n\nTASK: Search ONLY grooming guides for recommendations

CRITICAL: Search ONLY documents related to grooming, skincare, and personal care. DO NOT use clothing or hairstyle guides.

REQUIRED SEARCHES:
1. What skincare routines does the Grooming Guide recommend for this skin type?
2. What facial hair styles are suggested in the grooming guides?
3. What eyebrow grooming techniques are documented?
4. What other grooming practices are mentioned?

CITATION REQUIREMENT:
- Every grooming recommendation MUST cite "Grooming Guide" or similar grooming-specific source
- DO NOT cite "Clothing Style Guide" or "Hairstyle Guide" for grooming advice
- If a recommendation cannot be found in grooming guides, do not make it up

Every recommendation must cite the specific grooming guide section it came from.
Focus on evidence-based advice retrieved from the documents.`;
      break;
      
    case 'overall':
    default:
      taskPrompt = `\n\nTASK: Search all style guides for comprehensive recommendations, BUT keep citations category-specific

CRITICAL: When making recommendations, ONLY cite guides relevant to that specific category:
- Hairstyle advice → cite "Hairstyle Guide" ONLY
- Clothing advice → cite "Clothing Style Guide" ONLY
- Accessory advice → cite "Accessory Matching Guide" ONLY
- Color advice → cite "Color Theory Guide" ONLY

REQUIRED SEARCHES:
1. Search Hairstyle Guide for recommendations matching user's face shape
2. Search Clothing Style Guide for outfit suggestions matching user's features
3. Search Color Theory Guide for palettes matching user's skin tone
4. Search Grooming Guide for facial care recommendations (if applicable)
5. Search Accessory Matching Guide for complementary accessories

Based on retrieved documents:
- Provide overall style assessment (cite sources)
- Identify what's working (cite which guide confirms this)
- Prioritize top 3-5 improvements (cite guide recommendations)
- Suggest specific products mentioned in the guides (cite sources)

CITATION VALIDATION:
- NEVER cite "Hairstyle Guide" for clothing recommendations
- NEVER cite "Clothing Style Guide" for hairstyle recommendations
- NEVER cite "Accessory Guide" for hairstyle or clothing (unless about accessories)
- Each recommendation should have ONE clear, relevant citation

EVERY statement must reference retrieved style guide content FROM THE CORRECT CATEGORY.`;
      break;
  }
  
  const outputFormat = `\n\nOUTPUT FORMAT:
Return your response as valid JSON in this exact structure:

{
  "overall_assessment": "Brief 2-3 sentence summary based on retrieved style guides",
  "what_works": [
    "Specific things that are working well (cite which guide confirms this)"
  ],
  "improvements": [
    {
      "category": "hair" | "clothing" | "grooming" | "accessories",
      "current": "Description of current state",
      "suggestion": "Specific improvement from style guides",
      "reason": "Why this will work based on retrieved guide principles",
      "priority": "high" | "medium" | "low",
      "citation": {
        "source": "Exact guide name from File Search results",
        "page": "Page number or section if available",
        "principle": "Exact quote or principle from the retrieved document"
      }
    }
  ],
  "quick_wins": [
    "Simple changes from style guides (cite source)"
  ],
  "long_term": [
    "Bigger changes from style guides (cite source)"
  ],
  "confidence": 0.85,
  "sources_used": ["List of style guide names that were actually retrieved and used"]
}

CRITICAL REQUIREMENTS: 
- EVERY recommendation must include a citation from File Search results
- Do NOT make recommendations from general knowledge
- If no relevant style guide content is found, state this explicitly
- Be specific with guide names and sections in citations
- Provide actionable recommendations based on retrieved content`;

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

/**
 * Image Prompt Builder for Gemini 2.5 Flash Image
 * Maps facial analysis results to precise editing instructions
 * while maintaining facial identity and photorealistic appearance
 */

/**
 * Feature area to editing instruction mappings
 * Based on Gemini 2.5 Flash Image's ability to preserve identity while making targeted edits
 */
const FEATURE_EDIT_MAPPINGS = {
  // Jawline & Lower Third
  'Jawline & Lower Third': 'subtly enhance jawline definition, making it more chiseled and defined while maintaining natural appearance',
  'jawline': 'improve jawline definition and contour naturally',
  'chin': 'refine chin projection and shape for better facial balance',
  'lower third': 'enhance lower facial third proportions and definition',
  
  // Skin Quality
  'Skin Quality': 'smooth skin texture, even out complexion, reduce minor blemishes and pores while maintaining natural skin appearance and preserving skin tone',
  'skin': 'improve skin texture and clarity with natural-looking refinement',
  'texture': 'refine skin texture while keeping natural appearance',
  'acne': 'gently reduce visible blemishes while maintaining skin authenticity',
  
  // Eye Area
  'Eye Area': 'brighten under-eye area, reduce dark circles naturally, enhance eye definition while preserving exact eye color and shape',
  'under-eye': 'brighten and refresh under-eye area, reducing shadows naturally',
  'dark circles': 'reduce under-eye darkness and discoloration naturally',
  'eye bags': 'minimize under-eye puffiness while maintaining natural appearance',
  'canthal tilt': 'subtly enhance eye area appearance (note: canthal tilt cannot be changed non-surgically)',
  
  // Symmetry & Proportions
  'Facial Symmetry': 'gently improve facial symmetry by balancing left and right features naturally',
  'symmetry': 'enhance facial balance and symmetry subtly',
  'proportions': 'optimize facial proportions for better harmony',
  'Facial Proportions (Thirds/Fifths)': 'create subtle visual balance in facial proportions',
  
  // Midface & Cheekbones
  'Midface Ratio': 'subtly enhance cheekbone definition and midface structure',
  'cheekbones': 'enhance cheekbone definition and prominence naturally',
  'zygoma': 'improve zygomatic (cheekbone) projection subtly',
  
  // Nose
  'Nasal Aesthetics': 'refine nose bridge and tip proportions for better facial harmony',
  'nose': 'subtly refine nasal proportions and definition',
  'nose width': 'optimize nasal width proportions',
  'nose bridge': 'refine nose bridge contour naturally',
  
  // Lips & Mouth
  'Lip Aesthetics': 'improve lip symmetry and natural fullness while maintaining natural appearance',
  'lips': 'enhance lip definition and symmetry naturally',
  'mouth': 'refine mouth proportions and lip balance',
  
  // Eyebrows
  'eyebrows': 'shape and define eyebrows for better facial framing',
  'brow': 'enhance eyebrow shape and definition',
  
  // Overall Harmony
  'harmony': 'improve overall facial harmony and feature balance',
  'balance': 'create better visual balance across facial features',
};

/**
 * Build editing prompt from analysis results
 * @param {Object} analysisResults - The facial analysis results
 * @returns {string} - Prompt for Gemini 2.5 Flash Image
 */
export function buildTransformationPrompt(analysisResults) {
  if (!analysisResults || !analysisResults.features) {
    throw new Error('Invalid analysis results provided');
  }
  
  // Extract improvements from analysis
  const improvements = [];
  const appliedFeatures = [];
  
  // Process each analyzed feature
  for (const feature of analysisResults.features) {
    const featureName = feature.name;
    const score = feature.score || 50;
    
    // Only apply improvements for features scoring below 65 (below attractive threshold)
    // or features explicitly mentioned in topActions/leverage
    if (score < 65 || (feature.leverage && feature.leverage.trim().length > 0)) {
      // Find matching edit instruction
      let editInstruction = null;
      
      // Try exact match first
      if (FEATURE_EDIT_MAPPINGS[featureName]) {
        editInstruction = FEATURE_EDIT_MAPPINGS[featureName];
      } else {
        // Try partial match (e.g., "jawline" in "Jawline & Lower Third")
        for (const [key, value] of Object.entries(FEATURE_EDIT_MAPPINGS)) {
          if (featureName.toLowerCase().includes(key.toLowerCase()) ||
              key.toLowerCase().includes(featureName.toLowerCase())) {
            editInstruction = value;
            break;
          }
        }
      }
      
      if (editInstruction) {
        improvements.push(editInstruction);
        appliedFeatures.push(featureName);
      }
    }
  }
  
  // Add specific improvements from topActions if present
  if (analysisResults.topActions && Array.isArray(analysisResults.topActions)) {
    for (const action of analysisResults.topActions.slice(0, 3)) { // Top 3 actions only
      const actionText = action.action.toLowerCase();
      
      // Map action keywords to edits
      if (actionText.includes('skin')) {
        improvements.push('improve overall skin texture and clarity');
        appliedFeatures.push('Skin Quality');
      }
      if (actionText.includes('jaw') || actionText.includes('face')) {
        improvements.push('enhance facial structure definition');
        appliedFeatures.push('Facial Structure');
      }
    }
  }
  
  // Remove duplicates
  const uniqueImprovements = [...new Set(improvements)];
  const uniqueFeatures = [...new Set(appliedFeatures)];
  
  // If no improvements identified, use generic enhancement
  if (uniqueImprovements.length === 0) {
    uniqueImprovements.push(
      'subtly enhance overall facial harmony',
      'improve skin texture and clarity naturally',
      'optimize facial feature balance'
    );
  }
  
  // Construct the master prompt
  const prompt = `Edit this portrait photo with the following improvements while CRITICALLY maintaining:
- The person's exact facial identity, unique features, and ethnic characteristics
- Natural, photorealistic appearance (no cartoon, anime, or artificial effects)
- Original lighting conditions, shadows, and photo quality
- Background completely unchanged
- Photo resolution and framing identical
- Skin tone and natural coloring preserved exactly

Apply these specific enhancements:
${uniqueImprovements.map((imp, idx) => `${idx + 1}. ${imp}`).join('\n')}

IMPORTANT: This is a subtle, natural enhancement - the person must still look exactly like themselves, just with optimized features. Think professional retouching, not transformation. Maximum 10-15% change from original.

Style: Photorealistic portrait enhancement, subtle professional retouching following natural beauty standards.`;

  return {
    prompt: prompt.trim(),
    appliedFeatures: uniqueFeatures,
    improvementsCount: uniqueImprovements.length
  };
}

/**
 * Validate if analysis results are suitable for transformation
 * @param {Object} analysisResults - The analysis results
 * @returns {Object} - Validation result
 */
export function validateAnalysisForTransformation(analysisResults) {
  if (!analysisResults) {
    return {
      valid: false,
      reason: 'No analysis results provided'
    };
  }
  
  if (!analysisResults.features || !Array.isArray(analysisResults.features)) {
    return {
      valid: false,
      reason: 'Invalid analysis data structure'
    };
  }
  
  if (analysisResults.features.length === 0) {
    return {
      valid: false,
      reason: 'No facial features analyzed'
    };
  }
  
  // Check if there are any improvable features (score < 65)
  const improvableFeatures = analysisResults.features.filter(f => f.score < 65);
  
  if (improvableFeatures.length === 0) {
    return {
      valid: true,
      warning: 'Face already scores highly - transformation will be very subtle'
    };
  }
  
  return {
    valid: true,
    improvableCount: improvableFeatures.length
  };
}

/**
 * Extract weak link feature for priority enhancement
 * @param {Object} analysisResults
 * @returns {string}
 */
export function extractWeakLink(analysisResults) {
  if (analysisResults.weakLink) {
    return analysisResults.weakLink;
  }
  
  // Find lowest scoring feature as fallback
  if (analysisResults.features && analysisResults.features.length > 0) {
    const sorted = [...analysisResults.features].sort((a, b) => a.score - b.score);
    return sorted[0].name;
  }
  
  return 'Overall harmony';
}

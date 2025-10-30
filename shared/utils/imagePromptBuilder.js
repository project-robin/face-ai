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

const RECOMMENDATION_KEYWORD_MAPPINGS = [
  {
    keywords: ['skin', 'complexion', 'glow', 'texture', 'pigmentation', 'spots'],
    edit: 'improve overall skin clarity, even tone, and natural glow while preserving pores',
    feature: 'Skin Quality',
  },
  {
    keywords: ['acne', 'blemish', 'breakout', 'pimple'],
    edit: 'reduce visible blemishes and acne marks without erasing natural skin detail',
    feature: 'Skin Quality',
  },
  {
    keywords: ['jaw', 'jawline', 'lower third', 'chin'],
    edit: 'sharpen jawline definition and gently refine chin contour for balanced proportions',
    feature: 'Jawline & Lower Third',
  },
  {
    keywords: ['cheekbone', 'midface', 'zygo'],
    edit: 'subtly lift and define cheekbones to improve midface structure',
    feature: 'Cheekbones & Midface',
  },
  {
    keywords: ['nose', 'nasal', 'septum', 'bridge'],
    edit: 'refine nose bridge and tip proportions while keeping true anatomy',
    feature: 'Nasal Aesthetics',
  },
  {
    keywords: ['lip', 'mouth', 'smile'],
    edit: 'enhance lip symmetry and hydration with natural-looking definition',
    feature: 'Lip Aesthetics',
  },
  {
    keywords: ['eye', 'eyelid', 'undereye', 'dark circle', 'canthal', 'eyebag'],
    edit: 'brighten and smooth the eye area, reducing dark circles while preserving eye shape',
    feature: 'Eye Area',
  },
  {
    keywords: ['brow', 'eyebrow', 'arch'],
    edit: 'shape and groom eyebrows for clean, flattering framing',
    feature: 'Eyebrows',
  },
  {
    keywords: ['forehead', 'wrinkle', 'fine line'],
    edit: 'soften fine lines on the forehead with subtle retouching',
    feature: 'Forehead',
  },
  {
    keywords: ['hair', 'hairstyle', 'bang', 'fringe', 'volume', 'part'],
    edit: 'polish hairstyle with added volume, tidy flyaways, and refine the parting for a salon finish',
    feature: 'Hair Styling',
  },
  {
    keywords: ['makeup', 'eyeliner', 'blush', 'contour', 'highlight', 'mascara'],
    edit: 'apply refined natural makeup accents focusing on eyes, cheeks, and subtle contour',
    feature: 'Makeup Enhancement',
  },
  {
    keywords: ['posture', 'neck', 'pose', 'chin up'],
    edit: 'lift head posture slightly to elongate the neck line and improve camera presence',
    feature: 'Posture & Presentation',
  },
  {
    keywords: ['hydration', 'moisture', 'plump'],
    edit: 'increase skin hydration and healthy plumpness for a fresh appearance',
    feature: 'Skin Hydration',
  },
  {
    keywords: ['glasses', 'lens'],
    edit: 'remove lens glare and ensure eyewear looks polished',
    feature: 'Accessories',
  },
];

function normaliseText(value) {
  return (value || '').toString().trim();
}

function pushDistinct(target, value) {
  if (!value) return;
  if (!target.includes(value)) {
    target.push(value);
  }
}

function extractVisualEditsFromRecommendations(analysisResults) {
  const priorityEdits = [];
  const supportingEdits = [];
  const recommendationFeatures = [];

  const addEdit = (bucket, edit, featureLabel) => {
    if (!edit) return;
    pushDistinct(bucket, edit);
    if (featureLabel) {
      pushDistinct(recommendationFeatures, featureLabel);
    }
  };

  const mapTextToEdits = (text, bucket) => {
    const normalized = normaliseText(text);
    if (!normalized) return;

    const lower = normalized.toLowerCase();
    let matched = false;

    for (const mapping of RECOMMENDATION_KEYWORD_MAPPINGS) {
      if (mapping.keywords.some(keyword => lower.includes(keyword))) {
        addEdit(bucket, mapping.edit, mapping.feature);
        matched = true;
      }
    }

    if (!matched) {
      addEdit(bucket, `implement "${normalized}" visibly while keeping the look natural`, 'General Enhancement');
    }
  };

  if (Array.isArray(analysisResults?.topActions)) {
    const topThree = analysisResults.topActions.slice(0, 3);
    for (const action of topThree) {
      mapTextToEdits(action?.action, priorityEdits);
    }
  }

  if (Array.isArray(analysisResults?.shortTermTweaks)) {
    for (const tweak of analysisResults.shortTermTweaks) {
      mapTextToEdits(tweak, priorityEdits);
    }
  }

  if (Array.isArray(analysisResults?.longTermTweaks)) {
    for (const tweak of analysisResults.longTermTweaks) {
      mapTextToEdits(tweak, supportingEdits);
    }
  }

  if (Array.isArray(analysisResults?.features)) {
    for (const feature of analysisResults.features) {
      mapTextToEdits(feature?.leverage, supportingEdits);
    }
  }

  return {
    priorityEdits,
    supportingEdits,
    recommendationFeatures,
  };
}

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
  
  const recommendationSummary = extractVisualEditsFromRecommendations(analysisResults);

  const featureDrivenEdits = [...new Set(improvements)];
  const recommendationPriority = recommendationSummary.priorityEdits;
  const recommendationSupporting = recommendationSummary.supportingEdits;

  const criticalEdits = [...new Set([...featureDrivenEdits, ...recommendationPriority])];
  const supportingEdits = recommendationSupporting.filter(edit => !criticalEdits.includes(edit));

  const allFeatures = [...new Set([...appliedFeatures, ...recommendationSummary.recommendationFeatures])];

  if (criticalEdits.length === 0 && supportingEdits.length === 0) {
    criticalEdits.push(
      'subtly enhance overall facial harmony',
      'improve skin texture and clarity naturally',
      'optimize facial feature balance'
    );
  }

  const constraintsSection = `CONSTRAINTS:
- Preserve the person\'s identity, ethnic characteristics, and natural proportions
- Keep lighting, clothing, background, framing, and camera angle unchanged
- Photorealistic finish only; no stylization, glam filters, or over-smoothing
- Respect skin tone and texture with a maximum change of 15% from the original`;

  const criticalSection = `CRITICAL EDITS:
${criticalEdits.map((edit, idx) => `${idx + 1}. ${edit}`).join('\n')}`;

  const supportingSection = supportingEdits.length
    ? `SUPPORTING TOUCHES:
${supportingEdits.map((edit, idx) => `${idx + 1}. ${edit}`).join('\n')}`
    : '';

  const outputSection = `OUTPUT REQUIREMENTS:
- Deliver a single high-resolution portrait in the same format
- Maintain realistic skin micro-texture and hair detail
- Do not alter jewelry or add new accessories unless requested above`;

  const promptSections = [constraintsSection, criticalSection, supportingSection, outputSection]
    .filter(Boolean)
    .join('\n\n');

  return {
    prompt: promptSections.trim(),
    appliedFeatures: allFeatures,
    improvementsCount: criticalEdits.length + supportingEdits.length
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

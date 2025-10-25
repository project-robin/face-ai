/**
 * Format user profile data for AI analysis prompts
 * @param {Object} profile - User profile from Supabase
 * @returns {string} Formatted profile context for prompt injection
 */
export function formatUserProfileForPrompt(profile) {
  if (!profile) {
    return 'No demographic information provided.';
  }

  const parts = [];

  if (profile.age) {
    parts.push(`Age: ${profile.age} years old`);
  }

  if (profile.gender && profile.gender !== 'prefer-not-to-say') {
    parts.push(`Gender: ${profile.gender}`);
  }

  if (profile.ethnicity && profile.ethnicity !== 'prefer-not-to-say') {
    const ethnicityMap = {
      'caucasian': 'Caucasian/European',
      'african': 'African/African American',
      'east-asian': 'East Asian',
      'south-asian': 'South Asian',
      'hispanic': 'Hispanic/Latino',
      'middle-eastern': 'Middle Eastern',
      'mixed': 'Mixed/Multiracial',
      'other': 'Other ethnicity'
    };
    parts.push(`Ethnicity: ${ethnicityMap[profile.ethnicity] || profile.ethnicity}`);
  }

  if (profile.skin_type) {
    parts.push(`Skin Type: ${profile.skin_type}`);
  }

  if (profile.lifestyle_factors) {
    parts.push(`Lifestyle: ${profile.lifestyle_factors}`);
  }

  if (profile.health_goals && profile.health_goals.trim()) {
    parts.push(`Goals: ${profile.health_goals}`);
  }

  if (parts.length === 0) {
    return 'No demographic information provided.';
  }

  return parts.join('\n');
}

/**
 * Inject user profile into analysis prompt
 * @param {string} basePrompt - The base FACIAL_ANALYSIS_PROMPT
 * @param {Object} profile - User profile from Supabase
 * @returns {string} Prompt with user profile injected
 */
export function injectProfileIntoPrompt(basePrompt, profile) {
  const profileData = formatUserProfileForPrompt(profile);
  return basePrompt.replace('{{USER_PROFILE_DATA}}', profileData);
}

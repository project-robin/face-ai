/**
 * Gemini Response Parser
 * Extracts and parses JSON from Gemini API responses
 */

/**
 * Parse Gemini API response and extract JSON
 * 
 * @param {Object} data - Gemini API response data
 * @returns {Object} - Parsed JSON object
 * @throws {Error} - If response is invalid or JSON cannot be extracted
 */
export function parseGeminiResponse(data) {
  // Validate response structure
  if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
    console.error('Invalid Gemini response structure:', JSON.stringify(data, null, 2));
    throw new Error('No response from Gemini API');
  }

  const textResponse = data.candidates[0].content.parts[0].text;
  
  // Extract JSON using regex (handles markdown code blocks and extra text)
  const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
  
  if (!jsonMatch) {
    console.error('No JSON found in Gemini response:', textResponse);
    throw new Error('Invalid response format - no JSON found');
  }

  try {
    return JSON.parse(jsonMatch[0]);
  } catch (parseError) {
    console.error('JSON parse error:', parseError);
    console.error('Attempted to parse:', jsonMatch[0]);
    throw new Error('Invalid JSON in response');
  }
}

/**
 * Validate analysis result structure
 * 
 * @param {Object} result - Parsed analysis result
 * @returns {boolean} - true if valid
 * @throws {Error} - If required fields are missing
 */
export function validateAnalysisResult(result) {
  const requiredFields = [
    'abs', 'percentile', 'shortTerm', 'longTerm', 'sexualAppeal',
    'weakLink', 'weakLinkScore', 'features', 'topActions',
    'shortTermTweaks', 'longTermTweaks', 'citations', 'uncertainty'
  ];

  for (const field of requiredFields) {
    if (!(field in result)) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  // Validate arrays
  if (!Array.isArray(result.features) || result.features.length === 0) {
    throw new Error('features must be a non-empty array');
  }

  if (!Array.isArray(result.topActions) || result.topActions.length === 0) {
    throw new Error('topActions must be a non-empty array');
  }

  return true;
}

/**
 * Validate quality check result structure
 * 
 * @param {Object} result - Parsed quality check result
 * @returns {boolean} - true if valid
 * @throws {Error} - If required fields are missing
 */
export function validateQualityCheckResult(result) {
  if (typeof result.valid !== 'boolean') {
    throw new Error('valid field must be a boolean');
  }

  return true;
}


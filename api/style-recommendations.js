/**
 * Style Recommendations API
 * 
 * PURPOSE: Serverless function providing AI-powered style recommendations
 *          using Gemini File Search for grounded, cited advice
 * 
 * ENDPOINT: POST /api/style-recommendations
 * AUTH: Required (Bearer token)
 * 
 * REQUEST BODY:
 * {
 *   imageData: string (base64),
 *   mimeType: string,
 *   requestType: 'hairstyle' | 'outfit' | 'grooming' | 'overall'
 * }
 */

import { generateWithFileSearch, extractCitations } from '../shared/gemini/geminiClient.js';
import { buildStyleRecommendationPrompt } from '../shared/prompts/styleRecommendationPrompt.js';
import { authenticateUser, supabase } from '../shared/auth/supabaseAuth.js';
import { validateImageData } from '../shared/validation/imageValidator.js';

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Step 1: Authenticate user
    const user = await authenticateUser(req);
    console.log('[STYLE-RECS] Request from user:', user.id);

    // Step 2: Validate request body
    const { imageData, mimeType, requestType = 'overall' } = req.body;

    if (!imageData || !mimeType) {
      return res.status(400).json({
        error: 'Missing required fields: imageData, mimeType',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate image data
    const validation = validateImageData(imageData);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.error || 'Invalid image data',
        code: 'INVALID_IMAGE'
      });
    }

    // Validate request type
    const validTypes = ['hairstyle', 'outfit', 'grooming', 'overall'];
    if (!validTypes.includes(requestType)) {
      return res.status(400).json({
        error: `Invalid requestType. Must be one of: ${validTypes.join(', ')}`,
        code: 'INVALID_REQUEST_TYPE'
      });
    }

    // Step 3: Get user context (DNA analysis + style profile)
    console.log('[STYLE-RECS] Fetching user context...');
    
    // Get latest analysis for DNA data
    const { data: latestReport, error: reportError } = await supabase
      .from('analysis_reports')
      .select('analysis_data, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (reportError || !latestReport) {
      console.warn('[STYLE-RECS] No analysis found for user, using minimal context');
    }

    // Get user profile for demographics
    const { data: userProfile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    // Get style profile if exists (Phase 3 feature)
    const { data: styleProfile } = await supabase
      .from('user_style_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Build user context
    const userContext = {
      dnaAnalysis: latestReport?.analysis_data || {},
      demographics: {
        age: userProfile?.age,
        gender: userProfile?.gender,
        ethnicity: userProfile?.ethnicity
      },
      styleProfile: styleProfile || null
    };

    // Step 4: Build AI prompt with context and explicit instruction
    console.log('[STYLE-RECS] Building prompt for request type:', requestType);
    const basePrompt = buildStyleRecommendationPrompt(userContext, requestType);
    const finalPrompt = `
      ${basePrompt}

      IMPORTANT: You MUST use the provided style guide documents to answer this query. 
      Your primary goal is to find the best recommendations from the retrieved documents that match the user's profile and image.
      Do not use your general knowledge. Ground all recommendations in the provided context.
      Analyze the user's outfit in the image and provide specific, actionable improvements based on the style guides.
    `;

    // Step 5: Query using the modern, unified file search client
    console.log('[STYLE-RECS] Querying with modern File Search client...');
    const startTime = Date.now();
    let result;

    try {
      result = await generateWithFileSearch({
        prompt: finalPrompt,
        imageData: imageData,
        mimeType: mimeType,
        model: 'gemini-2.5-flash',
        enableFileSearch: true,
        temperature: 0.5, // Slightly higher temp for creative recommendations
        maxTokens: 4096   // Generous token limit for detailed advice
      });
    } catch (generationError) {
      console.error('[STYLE-RECS] AI generation failed:', generationError.message);
      // This catch block handles errors from generateWithFileSearch, including JSON parsing errors.
      throw new Error('Failed to get a valid structured response from the AI. The model may be overloaded.');
    }

    const duration = Date.now() - startTime;
    console.log('[STYLE-RECS] Query completed in', duration + 'ms');

    // Step 6: Extract data from the unified response
    const recommendations = result.json;
    const citations = extractCitations(result.grounding.metadata);

    // Add a final, hyper-specific validation to ensure the data contract is met.
    if (
      !recommendations || 
      typeof recommendations !== 'object' || 
      typeof recommendations.overall_assessment !== 'string' ||
      !Array.isArray(recommendations.improvements)
    ) {
        console.error('[STYLE-RECS] Invalid or incomplete recommendations object from AI:', recommendations);
        throw new Error('Received an invalid data structure from the AI.');
    }

    // Step 7: Save recommendation to database (for future learning)
    if (latestReport?.id) {
      try {
        await supabase
          .from('analysis_reports')
          .update({
            style_recommendations: {
              type: requestType,
              recommendations: recommendations,
              citations: citations,
              model: result.model,
              timestamp: new Date().toISOString()
            }
          })
          .eq('id', latestReport.id);
      } catch (saveError) {
        console.warn('[STYLE-RECS] Failed to save recommendations:', saveError.message);
        // Don't fail the request if saving fails
      }
    }

    // Step 8: Return response
    console.log('[STYLE-RECS] Success:', {
      userId: user.id,
      requestType: requestType,
      citationCount: citations.length,
      duration: duration
    });

    return res.status(200).json({
      success: true,
      requestType: requestType,
      recommendations: recommendations,
      citations: citations,
      sources: citations.map(c => ({
        guide: c.source || 'Style Guide',
        excerpt: c.excerpt?.substring(0, 200) || '',
        relevance: c.relevanceScore || 0
      })),
      metadata: {
        model: result.model,
        queryTime: duration,
        citationCount: citations.length,
        isGrounded: citations.length > 0,
        hasUserContext: !!latestReport
      }
    });

  } catch (error) {
    console.error('[STYLE-RECS] Error:', error);

    // Handle specific errors
    if (error.message === 'AUTH_REQUIRED') {
      return res.status(401).json({
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }

    if (error.message?.includes('API key')) {
      return res.status(503).json({
        error: 'AI service configuration error',
        code: 'API_KEY_ERROR'
      });
    }

    if (error.message?.includes('quota')) {
      return res.status(429).json({
        error: 'AI service quota exceeded. Please try again later.',
        code: 'QUOTA_EXCEEDED'
      });
    }
    
    if (error.message?.includes('Invalid JSON response')) {
      return res.status(500).json({
        error: 'Failed to get a valid structured response from the AI. The model may be overloaded.',
        code: 'INVALID_JSON_RESPONSE'
      });
    }

    // Generic error
    return res.status(500).json({
      error: 'Failed to generate style recommendations',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      code: 'GENERATION_FAILED'
    });
  }
}

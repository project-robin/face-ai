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

import { queryWithFileSearch } from '../shared/gemini/geminiFileSearchClient.js';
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

    // Step 3: Get File Search Store name
    const storeName = process.env.STYLE_GUIDES_STORE_NAME || process.env.FILE_SEARCH_STORE_ID;
    if (!storeName) {
      console.error('[STYLE-RECS] File search store env vars missing (STYLE_GUIDES_STORE_NAME or FILE_SEARCH_STORE_ID)');
      return res.status(503).json({
        error: 'Style recommendation service not configured. Please contact support.',
        code: 'SERVICE_NOT_CONFIGURED'
      });
    }

    if (!process.env.STYLE_GUIDES_STORE_NAME && process.env.FILE_SEARCH_STORE_ID) {
      console.warn('[STYLE-RECS] Using legacy FILE_SEARCH_STORE_ID env variable for file search store');
    }

    // Step 4: Get user context (DNA analysis + style profile)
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

    // Step 5: Build AI prompt with context
    console.log('[STYLE-RECS] Building prompt for request type:', requestType);
    const prompt = buildStyleRecommendationPrompt(userContext, requestType);

    // Step 6: Query File Search
    console.log('[STYLE-RECS] Querying File Search...');
    const startTime = Date.now();

    const result = await queryWithFileSearch({
      prompt: prompt,
      storeName: storeName,
      imageData: imageData,
      mimeType: mimeType
    });

    const duration = Date.now() - startTime;
    console.log('[STYLE-RECS] Query completed in', duration + 'ms');

    // Step 7: Parse and structure response
    let recommendations;
    try {
      // Try to parse as JSON if AI returned structured format
      recommendations = JSON.parse(result.text);
    } catch {
      // Fallback: Return as plain text
      recommendations = {
        overall_assessment: result.text.substring(0, 300),
        recommendations_text: result.text,
        structured: false
      };
    }

    // Step 8: Save recommendation to database (for future learning)
    try {
      await supabase
        .from('analysis_reports')
        .update({
          style_recommendations: {
            type: requestType,
            recommendations: recommendations,
            citations: result.citations,
            model: result.model,
            timestamp: new Date().toISOString()
          }
        })
        .eq('id', latestReport?.id);
    } catch (saveError) {
      console.warn('[STYLE-RECS] Failed to save recommendations:', saveError.message);
      // Don't fail the request if saving fails
    }

    // Step 9: Return response
    console.log('[STYLE-RECS] Success:', {
      userId: user.id,
      requestType: requestType,
      citationCount: result.citations?.length || 0,
      duration: duration
    });

    return res.status(200).json({
      success: true,
      requestType: requestType,
      recommendations: recommendations,
      citations: result.citations,
      sources: result.citations?.map(c => ({
        guide: c.source || 'Style Guide',
        excerpt: c.excerpt?.substring(0, 200) || '',
        relevance: c.score || 0
      })),
      metadata: {
        model: result.model,
        queryTime: duration,
        citationCount: result.citations?.length || 0,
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

    if (error.message?.includes('not found')) {
      return res.status(503).json({
        error: 'Style guides not available. Please contact support.',
        code: 'GUIDES_NOT_FOUND'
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

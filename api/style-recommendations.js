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
      .select('analysis_data, demographics, created_at')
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
      .select('age, gender, ethnicity, lifestyle_factors, health_goals, onboarding_completed')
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
        ethnicity: userProfile?.ethnicity,
        lifestyle_factors: userProfile?.lifestyle_factors,
        health_goals: userProfile?.health_goals,
        skinType: latestReport?.demographics?.skinType,
        fitzpatrickType: latestReport?.demographics?.fitzpatrickType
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
        fallbackModel: 'gemini-1.5-flash',
        enableFileSearch: true,
        temperature: 0.5, // Slightly higher temp for creative recommendations
        maxTokens: 4096   // Generous token limit for detailed advice
      });
    } catch (generationError) {
      console.error('[STYLE-RECS] AI generation failed:', generationError.message);
      
      // Provide specific error messages based on error type
      if (generationError.status === 503 || generationError.message?.includes('overloaded')) {
        throw new Error('AI service is temporarily busy. We tried multiple models but all are overloaded. Please try again in a minute.');
      }
      if (generationError.message?.includes('API key')) {
        throw new Error('AI service configuration error. Please contact support.');
      }
      if (generationError.message?.includes('quota')) {
        throw new Error('AI service quota exceeded. Please try again later.');
      }
      if (generationError.message?.includes('SAFETY')) {
        throw new Error('Content blocked by safety filters. Please try a different image.');
      }
      
      // Generic fallback
      throw new Error('Failed to generate recommendations. Please try again.');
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

    // NEW: Validate and match citations to recommendation categories
    console.log('[STYLE-RECS] Validating citation-recommendation matches...');
    
    const validatedRecommendations = recommendations.improvements.map((rec, index) => {
      const recCategory = rec.category || 'general'; // e.g., 'hair', 'clothing', 'accessories'
      
      // Map recommendation categories to citation categories
      const categoryMap = {
        'hair': 'hairstyle',
        'hairstyle': 'hairstyle',
        'clothing': 'clothing',
        'outfit': 'clothing',
        'accessories': 'accessories',
        'accessory': 'accessories',
        'color': 'color',
        'grooming': 'grooming'
      };
      
      const expectedCitationCategory = categoryMap[recCategory.toLowerCase()] || 'general';
      
      // Find citations matching this recommendation's category
      const matchingCitations = citations.filter(citation => {
        // Exact category match
        if (citation.category === expectedCitationCategory) return true;
        // Color applies to all categories (color is universal)
        if (citation.category === 'color') return true;
        return false;
      });

      // If no matching citations, find the best available one
      let assignedCitation;
      if (matchingCitations.length > 0) {
        // Sort by relevance score and pick the best one
        assignedCitation = matchingCitations.sort((a, b) =>
          (b.relevanceScore || 0) - (a.relevanceScore || 0)
        )[0];
      } else {
        // Find any citation from the guide(s) that match this category name
        const categoryGuides = {
          'hairstyle': ['Hairstyle', 'Hair'],
          'clothing': ['Clothing', 'Clothes', 'Outfit', 'Fashion'],
          'accessories': ['Accessory', 'Accessories', 'Watch', 'Jewelry', 'Bag'],
          'color': ['Color', 'Colour', 'Palette']
        };

        const guideKeywords = categoryGuides[expectedCitationCategory] || [];
        const categorySpecificCitation = citations.find(c => {
          const source = (c.source || '').toLowerCase();
          return guideKeywords.some(keyword => source.includes(keyword.toLowerCase()));
        });

        if (categorySpecificCitation) {
          assignedCitation = categorySpecificCitation;
        } else {
          // Final fallback - just use first available citation
          assignedCitation = citations[0] || {
            source: 'Style Analysis',
            category: expectedCitationCategory || 'general',
            excerpt: '',
            relevanceScore: 0
          };
        }
      }
      
      const citationValidated = matchingCitations.length > 0;
      
      if (!citationValidated) {
        console.warn(`[STYLE-RECS] Citation mismatch for ${recCategory} recommendation: assigned ${assignedCitation.source}`);
      }
      
      return {
        ...rec,
        citation: assignedCitation,  // Attach specific citation
        citationValidated: citationValidated
      };
    });

    console.log('[STYLE-RECS] Citation validation complete:', {
      totalRecommendations: validatedRecommendations.length,
      validated: validatedRecommendations.filter(r => r.citationValidated).length,
      mismatched: validatedRecommendations.filter(r => !r.citationValidated).length
    });

    // Step 7: Save recommendation to database (for future learning)
    if (latestReport?.id) {
      try {
        await supabase
          .from('analysis_reports')
          .update({
            style_recommendations: {
              type: requestType,
              recommendations: {
                ...recommendations,
                improvements: validatedRecommendations  // Save validated version
              },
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
      recommendations: {
        ...recommendations,
        improvements: validatedRecommendations  // Return validated recommendations
      },
      citations: citations,
      sources: citations.map(c => ({
        guide: c.source || 'Style Guide',
        category: c.category || 'general',  // Include category
        excerpt: c.excerpt?.substring(0, 200) || '',
        relevance: c.relevanceScore || 0
      })),
      metadata: {
        model: result.model,
        queryTime: duration,
        citationCount: citations.length,
        isGrounded: citations.length > 0,
        hasUserContext: !!latestReport,
        citationValidationRate: validatedRecommendations.length > 0
          ? validatedRecommendations.filter(r => r.citationValidated).length / validatedRecommendations.length
          : 0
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

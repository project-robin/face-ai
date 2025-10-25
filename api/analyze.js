// Shared modules
import { authenticateUser, supabase } from '../shared/auth/supabaseAuth.js';
import { validateImageData } from '../shared/validation/imageValidator.js';
import { FACIAL_ANALYSIS_PROMPT } from '../shared/prompts/facialAnalysisPrompt.js';
import { callGeminiAnalysisSDK } from '../shared/gemini/geminiClientSDK.js';
import { injectProfileIntoPrompt } from '../shared/utils/profileFormatter.js';

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Authenticate user
    const user = await authenticateUser(req);

    const { imageData, mimeType } = req.body;

    if (!imageData || !mimeType) {
      return res.status(400).json({ 
        error: 'Missing required fields: imageData and mimeType',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate image data
    validateImageData(imageData);

    // Fetch user profile for demographic-specific analysis
    let userProfile = null;
    try {
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('age, gender, ethnicity, skin_type, lifestyle_factors, health_goals')
        .eq('id', user.id)
        .single();
      
      if (!profileError && profile) {
        userProfile = profile;
      }
    } catch (profileErr) {
      console.log('[API] Profile fetch failed, continuing without demographics:', profileErr);
    }

    // Inject user profile into prompt for personalized analysis
    const personalizedPrompt = injectProfileIntoPrompt(FACIAL_ANALYSIS_PROMPT, userProfile);

    // Call Gemini API using Vercel AI SDK (type-safe with Zod validation)
    const result = await callGeminiAnalysisSDK({
      prompt: personalizedPrompt,
      imageData,
      mimeType
    });
    
    // CRITICAL DEBUG: Log actual Gemini response
    console.log('[API] Gemini returned:', JSON.stringify({
      abs: result.abs,
      percentile: result.percentile,
      shortTerm: result.shortTerm,
      longTerm: result.longTerm,
      featuresCount: result.features?.length
    }));
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Analysis error:', error);
    
    if (error.message === 'AUTH_REQUIRED') {
      return res.status(401).json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }
    
    if (error.message === 'INVALID_TOKEN') {
      return res.status(401).json({ 
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to analyze image. Please try again.',
      code: 'ANALYSIS_FAILED'
    });
  }
}

// Shared modules
import { authenticateUser } from '../shared/auth/supabaseAuth.js';
import { validateImageData } from '../shared/validation/imageValidator.js';
import { QUALITY_CHECK_PROMPT } from '../shared/prompts/qualityCheckPrompt.js';
import { callGeminiQualityCheckSDK } from '../shared/gemini/geminiClientSDK.js';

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

    // Call Gemini API using Vercel AI SDK (type-safe with Zod validation)
    const result = await callGeminiQualityCheckSDK({
      prompt: QUALITY_CHECK_PROMPT,
      imageData,
      mimeType
    });
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Quality check error:', error);
    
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
      error: 'Failed to check image quality. Please try again.',
      code: 'QUALITY_CHECK_FAILED'
    });
  }
}

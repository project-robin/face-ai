import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';

// Middleware to verify Supabase JWT token
async function authenticateUser(req) {
  const authHeader = req.headers.authorization || req.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('AUTH_REQUIRED');
  }

  const token = authHeader.substring(7);
  
  const { data: { user }, error } = await supabase.auth.getUser(token);
  
  if (error || !user) {
    throw new Error('INVALID_TOKEN');
  }

  return user;
}

// Validate image data
function validateImageData(base64Data) {
  if (!base64Data || typeof base64Data !== 'string') {
    throw new Error('Invalid image data');
  }
  
  const base64Regex = /^[A-Za-z0-9+/]+=*$/;
  if (!base64Regex.test(base64Data)) {
    throw new Error('Invalid base64 encoding');
  }
  
  const sizeInBytes = (base64Data.length * 3) / 4;
  const maxSize = 10 * 1024 * 1024;
  
  if (sizeInBytes > maxSize) {
    throw new Error('Image size exceeds 10MB limit');
  }
  
  return true;
}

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

    const qualityPrompt = `Analyze this image for facial analysis quality check. Return ONLY a JSON object with this structure:
{
  "valid": true/false,
  "reason": "explanation if invalid"
}

Requirements:
- Must be a frontal view of a face (head to neck visible)
- Neutral expression preferred
- Good lighting (no harsh shadows or overexposure)
- Face clearly visible (not blurry, not too far away)
- Single person in frame
- No sunglasses or face coverings

Return ONLY the JSON object, no other text.`;

    const requestBody = {
      contents: [
        {
          parts: [
            { text: qualityPrompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: imageData,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 256,
      },
    };

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error('Quality check service unavailable');
    }

    const data = await response.json();

    if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
      throw new Error('Invalid response from quality check service');
    }

    const textResponse = data.candidates[0].content.parts[0].text;
    const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      throw new Error('Invalid response format from quality check');
    }

    const result = JSON.parse(jsonMatch[0]);
    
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

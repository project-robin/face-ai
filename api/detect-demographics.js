import { authenticateUser } from '../shared/auth/supabaseAuth.js';
import { processImageForAnalysis } from '../shared/utils/imageProcessor.js';
import { DEMOGRAPHIC_DETECTION_PROMPT } from '../shared/prompts/demographicDetectionPrompt.js';
import { callGeminiDemographicDetectionSDK } from '../shared/gemini/geminiClientSDK.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ status: 'error', error: 'Method not allowed' });
    return;
  }

  try {
    await authenticateUser(req);
    const { imageData, mimeType } = req.body || {};

    if (!imageData || !mimeType) {
      res.status(400).json({
        status: 'invalid-image',
        error: 'Image data and mime type are required for demographic detection.',
      });
      return;
    }

    let sanitizedBase64 = null;
    let sanitizedMimeType = null;

    try {
      const processed = await processImageForAnalysis(imageData, mimeType);
      sanitizedBase64 = processed.base64;
      sanitizedMimeType = processed.mimeType;
    } catch (error) {
      console.error('[API][DEMOGRAPHICS] Provided image payload invalid:', error);
      res.status(400).json({
        status: 'invalid-image',
        error: 'Provided image data could not be processed. Please supply a valid image.',
      });
      return;
    }

    const detection = await callGeminiDemographicDetectionSDK({
      prompt: DEMOGRAPHIC_DETECTION_PROMPT,
      imageData: sanitizedBase64,
      mimeType: sanitizedMimeType,
    });

    res.status(200).json({
      status: 'success',
      detection,
    });
  } catch (error) {
    console.error('[API][DEMOGRAPHICS] Detection error:', error);

    if (error.message === 'AUTH_REQUIRED' || error.message === 'INVALID_TOKEN') {
      res.status(401).json({ status: 'error', error: error.message });
      return;
    }

    res.status(500).json({
      status: 'error',
      error: 'Failed to detect demographics. Please try again shortly.',
    });
  }
}

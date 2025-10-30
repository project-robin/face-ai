import { authenticateUser, supabase } from '../shared/auth/supabaseAuth.js';
import { processImageForAnalysis } from '../shared/utils/imageProcessor.js';
import { DEMOGRAPHIC_DETECTION_PROMPT } from '../shared/prompts/demographicDetectionPrompt.js';
import { callGeminiDemographicDetectionSDK } from '../shared/gemini/geminiClientSDK.js';

async function getLatestAnalysisImageUrl(userId) {
  try {
    const { data, error } = await supabase
      .from('analysis_reports')
      .select('image_url')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error('[API][DEMOGRAPHICS] Failed to fetch latest analysis image:', error);
      return null;
    }

    return data?.[0]?.image_url || null;
  } catch (error) {
    console.error('[API][DEMOGRAPHICS] Unexpected error fetching analysis image:', error);
    return null;
  }
}

async function getProfileAvatarUrl(userId) {
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('avatar_url')
      .eq('id', userId)
      .limit(1);

    if (error) {
      console.error('[API][DEMOGRAPHICS] Failed to fetch profile avatar:', error);
      return null;
    }

    return data?.[0]?.avatar_url || null;
  } catch (error) {
    console.error('[API][DEMOGRAPHICS] Unexpected error fetching profile avatar:', error);
    return null;
  }
}

async function fetchImageAsBase64(imageUrl) {
  const response = await fetch(imageUrl);

  if (!response.ok) {
    throw new Error(`Failed to download reference image (${response.status})`);
  }

  const mimeType = response.headers.get('content-type') || 'image/jpeg';
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  return {
    base64: buffer.toString('base64'),
    mimeType,
  };
}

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
    const user = await authenticateUser(req);
    const { imageData, mimeType, imageUrl } = req.body || {};

    let sanitizedBase64 = null;
    let sanitizedMimeType = null;

    if (imageData && mimeType) {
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
    } else {
      const fallbackUrl = imageUrl
        || await getLatestAnalysisImageUrl(user.id)
        || await getProfileAvatarUrl(user.id);

      if (!fallbackUrl) {
        res.status(202).json({
          status: 'pending',
          message: 'No reference image available yet. Upload a clear, front-facing photo to enable automatic detection.',
        });
        return;
      }

      try {
        const downloaded = await fetchImageAsBase64(fallbackUrl);
        const processed = await processImageForAnalysis(downloaded.base64, downloaded.mimeType);
        sanitizedBase64 = processed.base64;
        sanitizedMimeType = processed.mimeType;
      } catch (error) {
        console.error('[API][DEMOGRAPHICS] Failed to process reference image:', error);
        res.status(202).json({
          status: 'pending',
          message: 'Unable to process the reference image. Please upload a new, well-lit portrait to continue.',
        });
        return;
      }
    }

    if (!sanitizedBase64 || !sanitizedMimeType) {
      res.status(500).json({
        status: 'error',
        error: 'Reference image unavailable for demographic detection.',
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

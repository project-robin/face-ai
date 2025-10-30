import { supabase } from './supabaseClient';
import { getApiUrl } from '../config/api';

export interface DemographicDetection {
  ethnicity: string | null;
  ethnicityConfidence: number | null;
  skinType: string | null;
  skinTypeConfidence: number | null;
  fitzpatrickType: string | null;
  explanation?: string | null;
  reviewRecommended?: boolean;
}

export type DemographicDetectionResult =
  | { status: 'success'; detection: DemographicDetection }
  | { status: 'pending'; message?: string }
  | { status: 'invalid-image'; error: string };

async function getAuthToken(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();

  if (error || !session) {
    throw new Error('Authentication required. Please sign in.');
  }

  return session.access_token;
}

export interface DetectDemographicsPayload {
  imageUrl?: string;
  imageData?: string;
  mimeType?: string;
}

async function detectDemographicsRequest(
  payload: DetectDemographicsPayload = {},
  signal?: AbortSignal
): Promise<DemographicDetectionResult> {
  const token = await getAuthToken();

  const response = await fetch(getApiUrl('/api/detect-demographics'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
    signal,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : {};

  if (response.status === 202) {
    return {
      status: 'pending',
      message: data?.message || 'Detection pending. Provide a clear reference image to continue.',
    };
  }

  if (response.status === 400) {
    return {
      status: 'invalid-image',
      error: data?.error || 'The provided image could not be processed.',
    };
  }

  if (response.status === 401) {
    throw new Error('Your session has expired. Please sign in again.');
  }

  if (!response.ok) {
    throw new Error(data?.error || 'Demographic detection service is unavailable. Please try again later.');
  }

  return {
    status: 'success',
    detection: {
      ethnicity: data?.detection?.ethnicity ?? null,
      ethnicityConfidence: data?.detection?.ethnicityConfidence ?? null,
      skinType: data?.detection?.skinType ?? null,
      skinTypeConfidence: data?.detection?.skinTypeConfidence ?? null,
      fitzpatrickType: data?.detection?.fitzpatrickType ?? null,
      explanation: data?.detection?.explanation ?? null,
      reviewRecommended: data?.detection?.reviewRecommended ?? false,
    },
  };
}

export const demographicsService = {
  detectDemographics: detectDemographicsRequest,
};

export default demographicsService;

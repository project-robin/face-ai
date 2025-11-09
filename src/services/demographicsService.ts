import { supabase } from './supabaseClient';
import { getApiUrl } from '../config/api';

export interface DemographicDetection {
  ethnicity: string | null;
  ethnicityConfidence: number | null;
  skinType: string | null;
  skinTypeConfidence: number | null;
  fitzpatrickType: string | null;
  faceShape: string | null;
  faceShapeConfidence: number | null;
  faceShapeMeasurements?: any; // MediaPipe face shape measurements
  hairType: string | null;
  hairTypeConfidence: number | null;
  explanation?: string | null;
  reviewRecommended?: boolean;
}

export type DemographicDetectionResult =
  | { status: 'success'; detection: DemographicDetection }
  | { status: 'invalid-image'; error: string };

async function getAuthToken(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();

  if (error || !session) {
    throw new Error('Authentication required. Please sign in.');
  }

  return session.access_token;
}

export interface DetectDemographicsPayload {
  imageFile?: File;
  imageData?: string;
  mimeType?: string;
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

async function detectDemographicsRequest(
  payload: DetectDemographicsPayload = {},
  signal?: AbortSignal
): Promise<DemographicDetectionResult> {
  const token = await getAuthToken();

  let base64Data = payload.imageData;
  let mimeType = payload.mimeType;

  if (payload.imageFile) {
    base64Data = await fileToBase64(payload.imageFile);
    mimeType = payload.imageFile.type || 'image/jpeg';
  }

  if (!base64Data || !mimeType) {
    throw new Error('A reference image is required for demographic detection.');
  }

  const response = await fetch(getApiUrl('/api/utils?action=detect-demographics'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      imageData: base64Data,
      mimeType,
    }),
    signal,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : {};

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
      faceShape: data?.detection?.faceShape ?? null,
      faceShapeConfidence: data?.detection?.faceShapeConfidence ?? null,
      hairType: data?.detection?.hairType ?? null,
      hairTypeConfidence: data?.detection?.hairTypeConfidence ?? null,
      explanation: data?.detection?.explanation ?? null,
      reviewRecommended: data?.detection?.reviewRecommended ?? false,
    },
  };
}

export const demographicsService = {
  detectDemographics: detectDemographicsRequest,
};

export default demographicsService;

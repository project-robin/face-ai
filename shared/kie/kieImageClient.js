import { randomUUID } from 'crypto';
import { getSupabaseClient } from '../auth/supabaseAuth.js';

const DEFAULT_API_BASE_URL = 'https://api.kie.ai';
const DEFAULT_BUCKET = process.env.KIE_STORAGE_BUCKET || 'analysis-photos';
const DEFAULT_POLL_INTERVAL_MS = Number(process.env.KIE_POLL_INTERVAL_MS || 5000);
const DEFAULT_POLL_TIMEOUT_MS = Number(process.env.KIE_POLL_TIMEOUT_MS || 180000);
const MAX_CONSECUTIVE_ERRORS = Number(process.env.KIE_POLL_MAX_ERRORS || 3);

function getKieApiKey() {
  const apiKey = process.env.KIE_API_KEY;

  if (!apiKey) {
    throw new Error('Missing KIE API key. Set KIE_API_KEY in environment variables.');
  }

  return apiKey;
}

function getApiBaseUrl() {
  return process.env.KIE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL;
}

function getCallbackUrl() {
  return process.env.KIE_CALLBACK_URL?.trim() || null;
}

function getFileExtension(mimeType) {
  if (!mimeType) return 'png';
  if (mimeType.includes('png')) return 'png';
  if (mimeType.includes('webp')) return 'webp';
  if (mimeType.includes('gif')) return 'gif';
  return 'jpg';
}

function buildStoragePath(userId, mimeType) {
  const extension = getFileExtension(mimeType);
  const timestamp = Date.now();
  const id = randomUUID();
  const safeUserId = userId || 'anonymous';

  return `kie-inputs/${safeUserId}/${timestamp}-${id}.${extension}`;
}

async function uploadInputImage({ imageData, mimeType, userId }) {
  const supabase = getSupabaseClient();
  const path = buildStoragePath(userId, mimeType);

  const buffer = Buffer.from(imageData, 'base64');

  const { data, error } = await supabase.storage
    .from(DEFAULT_BUCKET)
    .upload(path, buffer, {
      contentType: mimeType,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(`Failed to upload image to storage: ${error.message}`);
  }

  // Use signed URL instead of public URL (more secure, works without public bucket)
  const { data: signedUrlData, error: urlError } = await supabase.storage
    .from(DEFAULT_BUCKET)
    .createSignedUrl(path, 3600); // 1 hour expiry - enough for KIE to download

  if (urlError) {
    throw new Error(`Failed to create signed URL for uploaded image: ${urlError.message}`);
  }

  if (!signedUrlData?.signedUrl) {
    throw new Error('Supabase did not return a signed URL for the uploaded image.');
  }

  return {
    path: data.path,
    publicUrl: signedUrlData.signedUrl, // KIE.AI can access this
  };
}

async function cleanupUploadedImage(path) {
  if (!path) return;

  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.storage
      .from(DEFAULT_BUCKET)
      .remove([path]);

    if (error) {
      console.warn('[KIE] Failed to remove uploaded input image:', error.message);
    }
  } catch (error) {
    console.warn('[KIE] Unexpected error cleaning up uploaded image:', error.message);
  }
}

async function createTask({ prompt, imageUrls, outputFormat, imageSize }) {
  const apiKey = getKieApiKey();
  const baseUrl = getApiBaseUrl();

  const payload = {
    model: 'google/nano-banana-edit',
    input: {
      prompt,
      image_urls: imageUrls,
    },
  };

  if (outputFormat) {
    payload.input.output_format = outputFormat;
  }

  if (imageSize) {
    payload.input.image_size = imageSize;
  }

  const callbackUrl = getCallbackUrl();
  if (callbackUrl) {
    payload.callBackUrl = callbackUrl;
  }

  const response = await fetch(`${baseUrl}/api/v1/jobs/createTask`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  let responseBody;

  try {
    responseBody = await response.json();
  } catch (error) {
    throw new Error(`Failed to parse KIE createTask response: ${error.message}`);
  }

  if (!response.ok || responseBody.code !== 200) {
    const message = responseBody?.message || responseBody?.msg || 'Unknown error';
    throw new Error(`KIE createTask failed (${response.status}): ${message}`);
  }

  const taskId = responseBody?.data?.taskId;

  if (!taskId) {
    throw new Error('KIE createTask response did not include a taskId.');
  }

  return {
    taskId,
    raw: responseBody,
  };
}

async function getTaskStatus(taskId) {
  const apiKey = getKieApiKey();
  const baseUrl = getApiBaseUrl();

  const response = await fetch(`${baseUrl}/api/v1/jobs/record-info?taskId=${encodeURIComponent(taskId)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (response.status === 404) {
    // Task not yet available – treat as pending rather than error
    return {
      state: 'PENDING',
      statusCode: 404,
    };
  }

  let responseBody;
  try {
    responseBody = await response.json();
  } catch (error) {
    throw new Error(`Failed to parse KIE record-info response: ${error.message}`);
  }

  if (!response.ok || responseBody.code !== 200) {
    const message = responseBody?.message || responseBody?.msg || 'Unknown error';
    throw new Error(`KIE record-info failed (${response.status}): ${message}`);
  }

  return responseBody.data;
}

async function pollUntilComplete(taskId, options = {}) {
  const intervalMs = options.intervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_POLL_TIMEOUT_MS;
  const maxErrors = options.maxErrors ?? MAX_CONSECUTIVE_ERRORS;

  const start = Date.now();
  let consecutiveErrors = 0;
  let pollCount = 0;

  console.log('[KIE] Starting to poll task:', taskId, { intervalMs, timeoutMs });

  while (Date.now() - start < timeoutMs) {
    try {
      pollCount++;
      const status = await getTaskStatus(taskId);
      consecutiveErrors = 0;

      const state = status?.state?.toLowerCase();
      console.log(`[KIE] Poll #${pollCount}: state=${state}, elapsed=${Date.now() - start}ms`);

      if (state === 'success') {
        return status;
      }

      // KIE docs: valid processing states are waiting, queuing, generating
      if (state === 'waiting' || state === 'queuing' || state === 'generating' || state === 'pending' || state === undefined) {
        await new Promise(resolve => setTimeout(resolve, intervalMs));
        continue;
      }

      if (state === 'fail' || state === 'failed' || state === 'callback_failed' || state === 'create_task_failed') {
        const failCode = status?.failCode || status?.errorCode || 'UNKNOWN';
        const failMsg = status?.failMsg || status?.errorMessage || 'Task failed';
        const error = new Error(`KIE task failed (${failCode}): ${failMsg}`);
        error.details = status;
        throw error;
      }

      // Unknown state - log and continue polling
      console.warn(`[KIE] Unknown task state: "${state}", continuing to poll...`);
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    } catch (error) {
      consecutiveErrors += 1;

      if (error.details) {
        throw error;
      }

      if (consecutiveErrors >= maxErrors) {
        throw new Error(`KIE polling failed: ${error.message}`);
      }

      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }
  }

  throw new Error('Timed out waiting for KIE task to complete.');
}

async function downloadResultImage(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to download generated image from KIE: ${response.status} ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');
  const mimeType = response.headers.get('content-type') || 'image/png';

  return {
    base64,
    mimeType,
  };
}

function parseResultJson(resultJson) {
  if (!resultJson) {
    throw new Error('KIE task did not include resultJson payload.');
  }

  try {
    if (typeof resultJson === 'string') {
      return JSON.parse(resultJson);
    }

    return resultJson;
  } catch (error) {
    throw new Error(`Failed to parse KIE resultJson: ${error.message}`);
  }
}

export async function generateKieImageTransformation({
  prompt,
  imageData,
  mimeType,
  userId,
  outputFormat,
  imageSize,
}) {
  if (!prompt || !imageData || !mimeType) {
    throw new Error('generateKieImageTransformation requires prompt, imageData, and mimeType.');
  }

  let uploadedPath = null;

  try {
    const upload = await uploadInputImage({ imageData, mimeType, userId });
    uploadedPath = upload.path;

    const createTaskResponse = await createTask({
      prompt,
      imageUrls: [upload.publicUrl],
      outputFormat,
      imageSize,
    });

    console.log('[KIE] Polling for task completion...');
    const taskStatus = await pollUntilComplete(createTaskResponse.taskId);
    console.log('[KIE] Task completed, status:', JSON.stringify(taskStatus, null, 2));
    
    const resultPayload = parseResultJson(taskStatus?.resultJson || taskStatus?.response?.resultJson);
    console.log('[KIE] Parsed result payload:', JSON.stringify(resultPayload, null, 2));

    const resultUrls = resultPayload?.resultUrls || resultPayload?.result_urls;
    console.log('[KIE] Result URLs:', resultUrls);

    if (!Array.isArray(resultUrls) || resultUrls.length === 0) {
      console.error('[KIE] No result URLs found. Full taskStatus:', taskStatus);
      throw new Error('KIE task completed but did not return any result URLs.');
    }

    const download = await downloadResultImage(resultUrls[0]);

    const fileExtension = getFileExtension(download.mimeType || outputFormat);

    return {
      success: true,
      imageData: download.base64,
      mimeType: download.mimeType,
      textResponse: null,
      fileExtension,
      meta: {
        taskId: createTaskResponse.taskId,
        resultUrls,
        status: taskStatus,
      },
    };
  } catch (error) {
    throw error;
  } finally {
    await cleanupUploadedImage(uploadedPath);
  }
}

export function isKieIntegrationEnabled() {
  const explicit = process.env.USE_KIE_IMAGE;

  if (explicit === 'true') {
    return true;
  }

  if (explicit === 'false') {
    return false;
  }

  return Boolean(process.env.KIE_API_KEY);
}

/**
 * Face Shape Detection Service
 * Uses MediaPipe Face Mesh for accurate, on-device face shape classification
 */

import { FaceShapeResult, FaceShapeError } from '../types/faceShape';
import {
  extractFaceMeasurements,
  classifyFaceShape,
  validateLandmarks,
  type Landmark,
} from '../utils/mediapipeHelpers';

// MediaPipe Face Mesh will be loaded dynamically
let FaceMesh: any = null;
let faceMeshInstance: any = null;

/**
 * Create a MediaPipe Face Mesh instance with a given CDN URL
 */
function createFaceMeshInstance(cdnUrl: string): any {
  return new FaceMesh({
    locateFile: (file: string) => {
      return `${cdnUrl}${file}`;
    },
  });
}

/**
 * Initialize MediaPipe Face Mesh with robust CDN fallback
 * Lazy loading to avoid blocking initial page load
 */
async function initializeMediaPipe(): Promise<void> {
  if (faceMeshInstance) return; // Already initialized

  // Multiple CDN options with fallbacks
  // Using exact working URLs from MediaPipe documentation
  const cdnOptions = [
    {
      baseUrl: 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/',
      files: ['face_mesh.js', 'face_mesh.wasm', 'face_mesh_solution_packed_assets.data', 'face_mesh_solution_packed_assets.js']
    },
    {
      baseUrl: 'https://unpkg.com/@mediapipe/face_mesh@latest/',
      files: ['face_mesh.js', 'face_mesh.wasm', 'face_mesh_solution_packed_assets.data', 'face_mesh_solution_packed_assets.js']
    },
    {
      baseUrl: 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@latest/',
      files: ['face_mesh.js', 'face_mesh.wasm', 'face_mesh_solution_packed_assets.data', 'face_mesh_solution_packed_assets.js']
    }
  ];

  let lastError: any = null;

  for (const option of cdnOptions) {
    try {
      console.log(`[FaceShape] Attempting to load MediaPipe from: ${option.baseUrl}`);

      // Dynamic import of MediaPipe
      const { FaceMesh: FaceMeshConstructor } = await import('@mediapipe/face_mesh');
      FaceMesh = FaceMeshConstructor;

      faceMeshInstance = new FaceMesh({
        locateFile: (file: string) => {
          return `${option.baseUrl}${file}`;
        },
      });

      // Configure Face Mesh
      faceMeshInstance.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      console.log(`[FaceShape] MediaPipe Face Mesh initialized successfully from ${option.baseUrl}`);
      return; // Success, exit the loop
    } catch (error) {
      console.warn(`[FaceShape] Failed to initialize MediaPipe from ${option.baseUrl}:`, error);
      lastError = error;

      // Clean up failed attempt
      if (faceMeshInstance) {
        try {
          faceMeshInstance.close();
        } catch (e) {
          // Ignore cleanup errors
        }
        faceMeshInstance = null;
      }

      // Continue to next CDN option
      continue;
    }
  }

  // If all CDNs failed
  console.error('[FaceShape] All MediaPipe CDN options failed');
  throw {
    code: 'MEDIAPIPE_LOAD_FAILED',
    message: 'Failed to load MediaPipe Face Mesh from all CDN sources. Using AI fallback.',
    details: lastError?.message || 'All CDN sources failed',
    fallbackRecommended: true,
  } as FaceShapeError;
}

/**
 * Load image from File object
 */
function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
}

/**
 * Process image with MediaPipe and extract landmarks
 */
async function extractLandmarks(image: HTMLImageElement): Promise<Landmark[]> {
  return new Promise((resolve, reject) => {
    if (!faceMeshInstance) {
      reject(new Error('MediaPipe not initialized'));
      return;
    }

    let resolved = false;

    faceMeshInstance.onResults((results: any) => {
      if (resolved) return;
      resolved = true;

      if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
        reject({
          code: 'NO_FACE_DETECTED',
          message: 'No face detected in image. Please ensure face is clearly visible.',
          fallbackRecommended: true,
        } as FaceShapeError);
        return;
      }

      // Get first face landmarks
      const landmarks = results.multiFaceLandmarks[0];

      // Convert to our format [x, y, z]
      const formattedLandmarks: Landmark[] = landmarks.map((lm: any) => [
        lm.x,
        lm.y,
        lm.z || 0,
      ]);

      resolve(formattedLandmarks);
    });

    // Timeout after 5 seconds
    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        reject({
          code: 'PROCESSING_ERROR',
          message: 'Face detection timed out. Using AI fallback.',
          fallbackRecommended: true,
        } as FaceShapeError);
      }
    }, 5000);

    // Send image for processing
    faceMeshInstance.send({ image });
  });
}

/**
 * Detect face shape from image file
 * Main entry point for face shape detection
 *
 * @param imageFile - Image file to analyze
 * @returns Promise with face shape result or throws FaceShapeError
 */
export async function detectFaceShape(imageFile: File): Promise<FaceShapeResult> {
  const startTime = performance.now();

  try {
    // Step 1: Initialize MediaPipe (if not already done)
    await initializeMediaPipe();

    // Step 2: Load image
    const image = await loadImageFromFile(imageFile);

    // Step 3: Extract facial landmarks
    const landmarks = await extractLandmarks(image);

    // Step 4: Validate landmarks
    if (!validateLandmarks(landmarks)) {
      throw {
        code: 'PROCESSING_ERROR',
        message: 'Invalid landmark data. Using AI fallback.',
        fallbackRecommended: true,
      } as FaceShapeError;
    }

    // Step 5: Calculate measurements
    const measurements = extractFaceMeasurements(landmarks);

    // Step 6: Classify face shape
    const { shape, confidence, reasoning } = classifyFaceShape(measurements);

    // Step 7: Tiered confidence threshold
    // 60%+ is useful information, better than "not detected"
    // Industry standard: accept >= 60%, flag < 75% for review
    if (confidence < 0.6) {
      console.warn('[FaceShape] Very low confidence detection:', confidence);
      throw {
        code: 'LOW_CONFIDENCE',
        message: `Face shape unclear (${Math.round(confidence * 100)}% confidence). Using AI fallback.`,
        fallbackRecommended: true,
      } as FaceShapeError;
    }
    
    // Flag medium confidence for transparency
    if (confidence < 0.75) {
      console.warn('[FaceShape] Medium confidence detection:', confidence, '- using with caution');
    }

    const processingTime = performance.now() - startTime;

    console.log('[FaceShape] Detection successful:', {
      shape,
      confidence,
      processingTime: `${processingTime.toFixed(0)}ms`,
      reasoning,
    });

    return {
      shape,
      confidence,
      measurements,
      landmarks: landmarks.map((lm) => [lm[0], lm[1], lm[2]]),
      processingTime,
      method: 'mediapipe',
    };
  } catch (error) {
    const processingTime = performance.now() - startTime;

    // Re-throw FaceShapeError as-is
    if ((error as any).code && (error as any).fallbackRecommended !== undefined) {
      console.warn('[FaceShape] Detection failed, recommending fallback:', error);
      throw error;
    }

    // Convert generic errors to FaceShapeError
    console.error('[FaceShape] Unexpected error:', error);
    throw {
      code: 'PROCESSING_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      fallbackRecommended: true,
    } as FaceShapeError;
  }
}

/**
 * Check if MediaPipe is supported in current browser
 */
export function isMediaPipeSupported(): boolean {
  // Check for required browser APIs
  const hasWebGL = (() => {
    try {
      const canvas = document.createElement('canvas');
      return !!(
        canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
      );
    } catch (e) {
      return false;
    }
  })();

  const hasWorker = typeof Worker !== 'undefined';
  const hasWasm = typeof WebAssembly !== 'undefined';

  return hasWebGL && hasWorker && hasWasm;
}

/**
 * Cleanup MediaPipe instance
 * Call this when component unmounts or is no longer needed
 */
export function cleanupMediaPipe(): void {
  if (faceMeshInstance) {
    try {
      faceMeshInstance.close();
      faceMeshInstance = null;
      console.log('[FaceShape] MediaPipe cleaned up');
    } catch (error) {
      console.warn('[FaceShape] Error during cleanup:', error);
    }
  }
}

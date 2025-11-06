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
 * Initialize MediaPipe Face Mesh using script tag approach
 * This avoids bundling issues that break MediaPipe's internal structure
 * Works reliably in both development and production
 */
async function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

/**
 * Initialize MediaPipe Face Mesh with robust CDN fallback
 * Lazy loading to avoid blocking initial page load
 * Enhanced for production reliability
 */
async function initializeMediaPipe(): Promise<void> {
  if (faceMeshInstance) return; // Already initialized

  console.log('[FaceShape] Initializing MediaPipe Face Mesh...');

  // Try multiple CDN options with fallbacks
  const cdnOptions = [
    {
      name: 'jsdelivr-0.4',
      baseUrl: 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4/',
      files: ['face_mesh.js', 'face_mesh.wasm', 'face_mesh_solution_packed_assets.data', 'face_mesh_solution_packed_assets.js']
    },
    {
      name: 'jsdelivr-latest',
      baseUrl: 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@latest/',
      files: ['face_mesh.js', 'face_mesh.wasm', 'face_mesh_solution_packed_assets.data', 'face_mesh_solution_packed_assets.js']
    },
    {
      name: 'unpkg-latest',
      baseUrl: 'https://unpkg.com/@mediapipe/face_mesh@latest/',
      files: ['face_mesh.js', 'face_mesh.wasm', 'face_mesh_solution_packed_assets.data', 'face_mesh_solution_packed_assets.js']
    }
  ];

  let lastError: any = null;

  for (const option of cdnOptions) {
    try {
      console.log(`[FaceShape] Attempting CDN: ${option.name} (${option.baseUrl})`);

      // Clean up any existing script
      const existingScript = document.querySelector(`script[src*="@mediapipe/face_mesh"]`);
      if (existingScript) {
        existingScript.remove();
      }

      // Load the main MediaPipe script
      await loadScript(`${option.baseUrl}face_mesh.js`);

      // Wait a bit for global to be populated
      await new Promise(resolve => setTimeout(resolve, 100));

      // Get FaceMesh from global scope (exposed by the script)
      const FaceMeshConstructor = (window as any).FaceMesh;
      if (!FaceMeshConstructor) {
        throw new Error('FaceMesh not found in global scope');
      }

      FaceMesh = FaceMeshConstructor;
      console.log('[FaceShape] FaceMesh loaded from CDN:', option.name);

      faceMeshInstance = new FaceMesh({
        locateFile: (file: string) => {
          return `${option.baseUrl}${file}`;
        },
      });

      // Configure Face Mesh with optimized settings
      faceMeshInstance.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      // Test initialization
      const testCanvas = document.createElement('canvas');
      testCanvas.width = 100;
      testCanvas.height = 100;
      const testCtx = testCanvas.getContext('2d');
      if (testCtx) {
        testCtx.fillStyle = '#fff';
        testCtx.fillRect(0, 0, 100, 100);
      }

      await new Promise<void>((resolve, reject) => {
        let resolved = false;
        faceMeshInstance!.onResults((_: any) => {
          if (!resolved) {
            resolved = true;
            resolve();
          }
        });

        setTimeout(() => {
          if (!resolved) {
            resolved = true;
            reject(new Error('MediaPipe test timeout'));
          }
        }, 10000);

        faceMeshInstance!.send({ image: testCanvas });
      });

      console.log(`[FaceShape] ✅ MediaPipe initialized successfully from ${option.name}`);
      return; // Success, exit the loop
    } catch (error) {
      console.warn(`[FaceShape] ❌ CDN ${option.name} failed:`, error.message || error);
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

      // Remove the script if it was added
      const script = document.querySelector(`script[src*="@mediapipe/face_mesh"]`);
      if (script) {
        script.remove();
      }

      // Continue to next CDN option
      continue;
    }
  }

  // If all CDNs failed
  console.error('[FaceShape] ❌ All MediaPipe CDN options failed. Last error:', lastError);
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
  const imageSize = (imageFile.size / 1024 / 1024).toFixed(2);

  console.log('[FaceShape] 🔍 Starting detection:', {
    fileName: imageFile.name,
    fileSize: `${imageSize}MB`,
    fileType: imageFile.type
  });

  try {
    // Step 1: Initialize MediaPipe (if not already done)
    console.log('[FaceShape] Step 1: Initializing MediaPipe...');
    await initializeMediaPipe();
    console.log('[FaceShape] ✅ MediaPipe initialized');

    // Step 2: Load image
    console.log('[FaceShape] Step 2: Loading image...');
    const image = await loadImageFromFile(imageFile);
    console.log('[FaceShape] ✅ Image loaded:', { width: image.width, height: image.height });

    // Step 3: Extract facial landmarks
    console.log('[FaceShape] Step 3: Extracting landmarks...');
    const landmarks = await extractLandmarks(image);
    console.log('[FaceShape] ✅ Landmarks extracted:', { count: landmarks.length });

    // Step 4: Validate landmarks
    console.log('[FaceShape] Step 4: Validating landmarks...');
    if (!validateLandmarks(landmarks)) {
      console.error('[FaceShape] ❌ Invalid landmark data');
      throw {
        code: 'PROCESSING_ERROR',
        message: 'Invalid landmark data. Using AI fallback.',
        fallbackRecommended: true,
      } as FaceShapeError;
    }
    console.log('[FaceShape] ✅ Landmarks valid');

    // Step 5: Calculate measurements
    console.log('[FaceShape] Step 5: Calculating measurements...');
    const measurements = extractFaceMeasurements(landmarks);
    console.log('[FaceShape] ✅ Measurements calculated');

    // Step 6: Classify face shape
    console.log('[FaceShape] Step 6: Classifying face shape...');
    const { shape, confidence, reasoning } = classifyFaceShape(measurements);
    console.log('[FaceShape] ✅ Classification complete');

    // Step 7: Log the complete detection result
    const processingTime = performance.now() - startTime;

    console.log('[FaceShape] 🎯 DETECTION COMPLETE:', {
      shape,
      confidence: `${(confidence * 100).toFixed(1)}%`,
      processingTime: `${processingTime.toFixed(0)}ms`,
      reasoning,
      landmarksCount: landmarks.length,
      method: 'mediapipe'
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
    const errorCode = (error as any)?.code || 'UNKNOWN_ERROR';

    // Enhanced error logging for production debugging
    console.error('[FaceShape] ❌ DETECTION FAILED:', {
      errorCode,
      message: (error as any)?.message || 'Unknown error',
      processingTime: `${processingTime.toFixed(0)}ms`,
      fileSize: `${imageSize}MB`,
      stack: (error as any)?.stack?.split('\n').slice(0, 3).join('\n')
    });

    // Re-throw FaceShapeError as-is
    if ((error as any).code && (error as any).fallbackRecommended !== undefined) {
      console.warn('[FaceShape] ⚠️ Recommending AI fallback due to:', errorCode);
      throw error;
    }

    // Convert generic errors to FaceShapeError
    console.error('[FaceShape] ⚠️ Converting to FaceShapeError:', error);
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

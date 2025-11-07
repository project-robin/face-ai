/**
 * Face Shape Detection Service
 * Uses MediaPipe FaceLandmarker (tasks-vision) for accurate, on-device face shape classification
 * Migrated from legacy Face Mesh to modern FaceLandmarker API
 */

import { FaceShapeResult, FaceShapeError } from '../types/faceShape';
import {
  extractFaceMeasurements,
  classifyFaceShape,
  validateLandmarks,
  type Landmark,
} from '../utils/mediapipeHelpers';

// Import FaceLandmarker from tasks-vision
import type { FaceLandmarker as FaceLandmarkerType } from '@mediapipe/tasks-vision';

// MediaPipe FaceLandmarker singleton
let faceLandmarkerInstance: FaceLandmarkerType | null = null;
let initializationPromise: Promise<void> | null = null;
let isInitializing = false;

/**
 * Initialize MediaPipe FaceLandmarker with singleton pattern
 * Uses modern tasks-vision API with proper WASM support
 */
async function initializeMediaPipe(): Promise<void> {
  // Return existing instance
  if (faceLandmarkerInstance) return;
  
  // Wait for ongoing initialization
  if (initializationPromise) {
    console.log('[FaceShape] Waiting for existing initialization...');
    return initializationPromise;
  }

  // Prevent concurrent initializations
  if (isInitializing) {
    throw {
      code: 'MEDIAPIPE_LOAD_FAILED',
      message: 'MediaPipe is already initializing',
      fallbackRecommended: true,
    } as FaceShapeError;
  }

  console.log('[FaceShape] Starting FaceLandmarker initialization...');
  isInitializing = true;

  initializationPromise = (async () => {
    try {
      // Dynamically import FaceLandmarker and FilesetResolver
      const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');

      // Use Google Cloud Storage for WASM files (official MediaPipe CDN)
      // The FilesetResolver will automatically detect SIMD support and load the correct files
      const visionTasksWasmPath = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
      
      console.log('[FaceShape] Loading WASM from:', visionTasksWasmPath);
      const filesetResolver = await FilesetResolver.forVisionTasks(visionTasksWasmPath);
      console.log('[FaceShape] ✅ WASM fileset resolved');

      // Model path from Google CDN
      const modelPath = 'https://storage.googleapis.com/mediapipe-assets/face_landmarker.task';

      console.log('[FaceShape] Loading model from:', modelPath);
      // Create FaceLandmarker instance
      faceLandmarkerInstance = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: modelPath,
          delegate: 'GPU', // Use GPU acceleration if available
        },
        runningMode: 'IMAGE',
        numFaces: 1,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });

      console.log('[FaceShape] ✅ FaceLandmarker initialized successfully');
    } catch (error) {
      faceLandmarkerInstance = null;
      console.error('[FaceShape] ❌ FaceLandmarker init failed:', error);
      throw {
        code: 'MEDIAPIPE_LOAD_FAILED',
        message: 'Failed to load FaceLandmarker. Using AI fallback.',
        details: error instanceof Error ? error.message : String(error),
        fallbackRecommended: true,
      } as FaceShapeError;
    } finally {
      isInitializing = false;
      initializationPromise = null;
    }
  })();

  return initializationPromise;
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
 * Process image with FaceLandmarker and extract landmarks
 */
async function extractLandmarks(image: HTMLImageElement): Promise<Landmark[]> {
  if (!faceLandmarkerInstance) {
    throw new Error('FaceLandmarker not initialized');
  }

  try {
    console.log('[FaceShape] Detecting face landmarks...');
    const startTime = performance.now();
    
    // Process image with FaceLandmarker
    const result = faceLandmarkerInstance.detect(image);
    
    const processingTime = performance.now() - startTime;
    console.log('[FaceShape] Detection completed in', processingTime.toFixed(0), 'ms');

    // Check if any faces were detected
    if (!result.faceLandmarks || result.faceLandmarks.length === 0) {
      throw {
        code: 'NO_FACE_DETECTED',
        message: 'No face detected. Ensure face is clearly visible.',
        fallbackRecommended: true,
      } as FaceShapeError;
    }

    // Extract first face landmarks (478 points)
    const landmarks = result.faceLandmarks[0];
    console.log('[FaceShape] Detected', landmarks.length, 'landmarks');

    // Convert to our Landmark format [x, y, z]
    const formattedLandmarks: Landmark[] = landmarks.map((lm) => [
      lm.x,
      lm.y,
      lm.z || 0,
    ]);

    return formattedLandmarks;
  } catch (error) {
    if ((error as any).code) {
      throw error; // Re-throw FaceShapeError
    }
    
    console.error('[FaceShape] Landmark extraction failed:', error);
    throw {
      code: 'PROCESSING_ERROR',
      message: 'Face detection failed. Using AI fallback.',
      details: error instanceof Error ? error.message : String(error),
      fallbackRecommended: true,
    } as FaceShapeError;
  }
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
 * Check if MediaPipe FaceLandmarker is supported in current browser
 */
export function isMediaPipeSupported(): boolean {
  // Check for WebAssembly support (required for FaceLandmarker)
  if (typeof WebAssembly === 'undefined') {
    console.warn('[FaceShape] WebAssembly not supported in this browser');
    return false;
  }

  // Check for modern browser features
  if (!window.Worker || !window.Promise) {
    console.warn('[FaceShape] Missing required browser features');
    return false;
  }

  // FaceLandmarker is supported in modern browsers
  return true;
}

/**
 * Cleanup FaceLandmarker instance
 */
export function cleanupMediaPipe(): void {
  if (faceLandmarkerInstance) {
    try {
      faceLandmarkerInstance.close();
      faceLandmarkerInstance = null;
      initializationPromise = null;
      isInitializing = false;
      console.log('[FaceShape] FaceLandmarker cleaned up');
    } catch (error) {
      console.warn('[FaceShape] Cleanup error:', error);
    }
  }
}

/**
 * Get face data from image file
 * This function is used to extract face measurements and skin regions
 * and return them in a structured format.
 *
 * @param imageFile - Image file to analyze
 * @returns Promise with face data or throws FaceShapeError
 */
export async function getFaceData(imageFile: File): Promise<any> {
  try {
    const result = await detectFaceShape(imageFile);
    return result;
  } catch (error) {
    console.error('[FaceShape] ❌ getFaceData FAILED:', error);
    throw error;
  }
}

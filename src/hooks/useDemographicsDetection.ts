import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import demographicsService, {
  DemographicDetection,
  DemographicDetectionResult,
} from '../services/demographicsService';

type DetectionStatus = 'idle' | 'detecting' | 'pending' | 'success' | 'error';

interface DetectionState {
  status: DetectionStatus;
  detection: DemographicDetection | null;
  message?: string;
  error?: string | null;
}

interface UseDemographicsDetectionOptions {
  enabled?: boolean;
  imageUrl?: string;
  initialEthnicity?: string | null;
  initialSkinType?: string | null;
}

interface UseDemographicsDetectionReturn {
  status: DetectionStatus;
  detection: DemographicDetection | null;
  message?: string;
  error?: string | null;
  isLoading: boolean;
  retry: () => Promise<void>;
}

function normaliseInitialDetection(
  ethnicity: string | null | undefined,
  skinType: string | null | undefined
): DemographicDetection | null {
  if (!ethnicity && !skinType) {
    return null;
  }

  return {
    ethnicity: ethnicity ?? null,
    ethnicityConfidence: null,
    skinType: skinType ?? null,
    skinTypeConfidence: null,
    fitzpatrickType: null,
    explanation: null,
    reviewRecommended: false,
  };
}

export function useDemographicsDetection(
  options: UseDemographicsDetectionOptions
): UseDemographicsDetectionReturn {
  const { enabled = true, imageUrl, initialEthnicity, initialSkinType } = options;

  const initialDetection = useMemo(
    () => normaliseInitialDetection(initialEthnicity, initialSkinType),
    [initialEthnicity, initialSkinType]
  );

  const [state, setState] = useState<DetectionState>(() => ({
    status: initialDetection ? 'success' : 'idle',
    detection: initialDetection,
    message: undefined,
    error: null,
  }));

  const abortControllerRef = useRef<AbortController | null>(null);
  const initialisedRef = useRef(false);
  const lastImageUrlRef = useRef<string | undefined>(imageUrl);

  const applyResult = useCallback((result: DemographicDetectionResult) => {
    if (result.status === 'pending') {
      setState(prev => ({
        status: 'pending',
        detection: prev.detection,
        message: result.message,
        error: null,
      }));
      return;
    }

    if (result.status === 'invalid-image') {
      setState(prev => ({
        status: 'error',
        detection: prev.detection,
        message: undefined,
        error: result.error,
      }));
      return;
    }

    setState({
      status: 'success',
      detection: result.detection,
      message: undefined,
      error: null,
    });
  }, []);

  const runDetection = useCallback(async () => {
    if (!enabled) {
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setState(prev => ({
      status: 'detecting',
      detection: prev.detection,
      message: undefined,
      error: null,
    }));

    try {
      const result = await demographicsService.detectDemographics({ imageUrl }, controller.signal);
      if (controller.signal.aborted) {
        return;
      }

      applyResult(result);
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }

      const message = error instanceof Error ? error.message : 'Failed to run demographic detection.';
      setState(prev => ({
        status: 'error',
        detection: prev.detection,
        message: undefined,
        error: message,
      }));
    } finally {
      if (!abortControllerRef.current?.signal.aborted) {
        abortControllerRef.current = null;
      }
    }
  }, [applyResult, enabled, imageUrl]);

  useEffect(() => {
    if (!enabled || initialisedRef.current) {
      return () => {
        abortControllerRef.current?.abort();
      };
    }

    initialisedRef.current = true;
    runDetection();

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [enabled, runDetection]);

  useEffect(() => {
    if (!enabled) {
      abortControllerRef.current?.abort();
      return;
    }

    if (lastImageUrlRef.current === imageUrl) {
      return;
    }

    lastImageUrlRef.current = imageUrl;

    if (!initialisedRef.current) {
      return;
    }

    runDetection();
  }, [enabled, imageUrl, runDetection]);

  useEffect(() => () => {
    abortControllerRef.current?.abort();
  }, []);

  return {
    status: state.status,
    detection: state.detection,
    message: state.message,
    error: state.error ?? null,
    isLoading: state.status === 'detecting',
    retry: runDetection,
  };
}

export default useDemographicsDetection;

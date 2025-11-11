import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ResultsView } from '../components/ResultsView';
import { SignatureResultsView } from '../components/SignatureResults';
import { AnalysisResult } from '../services/geminiService';
import { SignatureAnalysis } from '../types/signature';
import { useAuth } from '../contexts/AuthContext';
import { reportsService, profileService } from '../services/supabaseClient';
import { generateTransformation, checkTransformationCredits } from '../services/transformationService';
import { TransformationView } from '../components/TransformationView';
import { ImageDisplay } from '../components/ImageDisplay';
import { motion } from 'framer-motion';
import { ComingSoonModal } from '../components/ComingSoonModal';
import { resolveFaceShape, mergeFaceShapeIntoDemographics } from '../utils/faceShapeResolver';
import { AdaptivePlaybookPanel } from '../components/AdaptivePlaybookPanel';
import { buildAdaptivePlaybook, buildAdaptivePlaybookFromSignature } from '../utils/playbookBuilder';
import demographicsService, { DemographicDetection } from '../services/demographicsService';
import { Sparkles, Scan } from 'lucide-react';
import { DemographicsSummaryCard, DemographicStatus } from '../components/insights/DemographicsSummaryCard';
import { AestheticJourneySection } from '../components/insights/AestheticJourneySection';
import { StyleIntelligenceHeader } from '../components/insights/StyleIntelligenceHeader';
import { LandmarkVisualization } from '../components/LandmarkVisualization';
import {
  buildReportSnapshot,
  extractAnalysisFormat as extractAnalysisFormatCanonical,
  mergeDemographics as mergeDemographicsCanonical
} from '../shared/reportSnapshot';

// Type guard to check if analysis is signature analysis (Glow) or legacy analysis
function isSignatureAnalysis(analysis: any): analysis is SignatureAnalysis {
  return analysis && typeof analysis === 'object' && 
    'aestheticArchetype' in analysis && 
    'signatureTraits' in analysis &&
    'colorPalette' in analysis &&
    'enhancementOpportunities' in analysis;
}

// Type guard to check if response has combined format (both legacy + signature)
function isCombinedAnalysis(analysis: any): boolean {
  return analysis && 
    typeof analysis === 'object' && 
    'legacy' in analysis && 
    'signature' in analysis;
}

// Extract legacy and signature from combined or single-format response
function extractAnalysisFormat(analysis: any): { 
  legacy: AnalysisResult | null; 
  signature: SignatureAnalysis | null 
} {
  // Check if it's combined format (new)
  if (isCombinedAnalysis(analysis)) {
    return {
      legacy: analysis.legacy as AnalysisResult,
      signature: analysis.signature as SignatureAnalysis,
    };
  }
  
  // Check if it's pure signature (backward compatibility)
  if (isSignatureAnalysis(analysis)) {
    return {
      legacy: null,
      signature: analysis,
    };
  }
  
  // Otherwise it's pure legacy (backward compatibility)
  return {
    legacy: analysis as AnalysisResult,
    signature: null,
  };
}

async function readFileAsBase64(file: File): Promise<string> {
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

type TabType = 'analysis' | 'signature' | 'playbook' | 'timeline' | 'products' | 'community' | 'forecast';

interface ResultsLocationState {
  results?: AnalysisResult;
  originalImage?: File;
  reportId?: string;
  imageUrl?: string | null;
  faceLandmarks?: number[][] | null;  // 478 MediaPipe landmarks for visualization
}

export function ResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();

  const locationState = (location.state || {}) as ResultsLocationState;

  const [analysisResults, setAnalysisResults] = useState<AnalysisResult | null>(locationState.results ?? null);
  const [reportId, setReportId] = useState<string | null>(locationState.reportId ?? null);
  const [remoteImageUrl, setRemoteImageUrl] = useState<string | null>(locationState.imageUrl ?? null);
  const originalImageFile: File | undefined = locationState.originalImage;

  // CRITICAL: Track if we've already initiated a save to prevent React StrictMode double-saves
  // This useRef persists across re-renders and prevents duplicate database inserts
  const saveInitiatedRef = useRef(false);

  // Track previous results to detect when new analysis arrives
  const previousResultsRef = useRef<AnalysisResult | null>(null);

  // CRITICAL FIX: Always initialize saved as false to allow MediaPipe data updates
  // Even if reportId exists, we need to update it with MediaPipe face shape data
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedReportId, setSavedReportId] = useState<string | null>(reportId);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportLoadError, setReportLoadError] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('analysis');
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [comingSoonFeature, setComingSoonFeature] = useState('');
  const [demographics, setDemographics] = useState<DemographicDetection | null>(analysisResults?.demographics ?? null);
  const [demographicsStatus, setDemographicsStatus] = useState<DemographicStatus>(
    analysisResults?.demographics ? 'success' : 'idle'
  );
  const [demographicsError, setDemographicsError] = useState<string | null>(null);
  const detectionPromiseRef = useRef<Promise<DemographicDetection | null> | null>(null);
  const profileUpdateRef = useRef(false);
  const [showLandmarkViz, setShowLandmarkViz] = useState(false);
  const [faceLandmarks, setFaceLandmarks] = useState<number[][] | null>(locationState.faceLandmarks ?? null);

  const previewInBeta = true;

  // Build playbook for both legacy and signature analysis
  const playbook = useMemo(() => {
    if (!analysisResults) return null;

    // Handle combined analysis
    if (isCombinedAnalysis(analysisResults)) {
      const combined = analysisResults as any as { legacy: AnalysisResult; signature: SignatureAnalysis };
      if (combined.legacy) {
        return buildAdaptivePlaybook(combined.legacy);
      }
      if (combined.signature) {
        return buildAdaptivePlaybookFromSignature(combined.signature);
      }
      return null;
    }

    // Check if it's legacy analysis (has abs, topActions, etc.)
    if ('abs' in analysisResults && 'topActions' in analysisResults) {
      return buildAdaptivePlaybook(analysisResults as AnalysisResult);
    }

    // Check if it's signature analysis
    if ('aestheticArchetype' in analysisResults) {
      return buildAdaptivePlaybookFromSignature(analysisResults as SignatureAnalysis);
    }

    return null;
  }, [analysisResults]);

  // Debug logging to verify data flow
  useEffect(() => {
    console.log('[ResultsPage] Received results:', {
      hasResults: !!analysisResults,
      absScore: analysisResults?.abs,
      reportId,
    });
  }, [analysisResults, reportId]);

  useEffect(() => {
    let objectUrl: string | null = null;
    if (originalImageFile) {
      objectUrl = URL.createObjectURL(originalImageFile);
      setPreviewImageUrl(objectUrl);
    } else {
      setPreviewImageUrl(remoteImageUrl ?? null);
    }

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [originalImageFile, remoteImageUrl]);

  useEffect(() => {
    if (!user || !reportId || analysisResults || loadingReport) {
      return;
    }

    let isCancelled = false;
    setLoadingReport(true);
    setReportLoadError(null);

    reportsService
      .getReport(reportId, user.id)
      .then(async ({ data, error }) => {
        if (isCancelled) return;

        if (error) {
          console.error('[ResultsPage] Failed to fetch saved report:', error);
          setReportLoadError('Failed to load your saved report.');
          return;
        }

        if (!data) {
          setReportLoadError('Report not found.');
          return;
        }

        setAnalysisResults(data.analysis_data as AnalysisResult);
        setSaved(true);
        setSavedReportId(data.id);
        setRemoteImageUrl(data.image_url ?? null);

        // Load face geometry from server-provided analysis_data
        const analysisData = data.analysis_data as any;
        const faceGeometry = analysisData?.faceGeometry;
        const dbDemographics = analysisData?.demographics ?? null;

        const mergedDbDemographics = dbDemographics ? {
          ...dbDemographics,
          // Use database face_shape columns if available, otherwise use demographics
          faceShape: data.face_shape || dbDemographics.faceShape || null,
          faceShapeConfidence: data.face_shape_confidence || dbDemographics.faceShapeConfidence || null,
          faceShapeMeasurements: data.face_shape_measurements || dbDemographics.faceShapeMeasurements,
        } : null;

        setDemographics(mergedDbDemographics);
        setDemographicsStatus(analysisData?.demographics ? 'success' : 'idle');
        setReportId(data.id);

        // Load landmarks from faceGeometry (new) or fallback to legacy face_shape_landmarks column
        if (faceGeometry?.landmarks478 && Array.isArray(faceGeometry.landmarks478)) {
          setFaceLandmarks(faceGeometry.landmarks478 as number[][]);
          console.log('[ResultsPage] Loaded', faceGeometry.landmarks478.length, 'landmarks from faceGeometry');
        } else if (data.face_shape_landmarks && Array.isArray(data.face_shape_landmarks)) {
          // Legacy fallback for reports created before faceGeometry integration
          setFaceLandmarks(data.face_shape_landmarks as number[][]);
          console.log('[ResultsPage] Loaded', data.face_shape_landmarks.length, 'landmarks from legacy column');
        } else {
          console.warn('[ResultsPage] No landmarks available for this report');
        }

        if ((data.analysis_data as AnalysisResult)?.demographics && user) {
          try {
            await refreshProfile();
          } catch (refreshError) {
            console.warn('[ResultsPage] Failed to refresh profile after loading report:', refreshError);
          }
        }
      })
      .catch(error => {
        if (isCancelled) return;
        console.error('[ResultsPage] Error fetching report:', error);
        setReportLoadError('Failed to load your saved report.');
      })
      .finally(() => {
        if (!isCancelled) {
          setLoadingReport(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [user, reportId, analysisResults, loadingReport, refreshProfile]);

  const runDemographicDetection = useCallback(
    async (force = false): Promise<DemographicDetection | null> => {
      if (!originalImageFile) {
        return demographics ?? null;
      }

      if (!force && demographics && demographicsStatus === 'success') {
        return demographics;
      }

      if (!force && detectionPromiseRef.current) {
        return detectionPromiseRef.current;
      }

      if (force) {
        profileUpdateRef.current = false;
      }

      const detectionTask = (async () => {
        setDemographicsStatus('loading');
        setDemographicsError(null);

        try {
          const base64 = await readFileAsBase64(originalImageFile);
          const result = await demographicsService.detectDemographics({
            imageData: base64,
            mimeType: originalImageFile.type,
          });

          if (result.status === 'invalid-image') {
            setDemographicsStatus('error');
            setDemographicsError(result.error);
            return null;
          }

          const detection = result.detection;

          // CRITICAL FIX: Merge AI demographics with existing MediaPipe face shape
          // The AI demographics service returns faceShape: null (per demographicDetectionPrompt.js:39)
          // We ALWAYS preserve the MediaPipe-detected face shape if it exists from analysis results
          // Priority: MediaPipe (from analysisResults) > existing demographics > AI detection
          const mediapipeFaceShape = analysisResults?.demographics?.faceShape;
          const mediapipeFaceShapeConfidence = analysisResults?.demographics?.faceShapeConfidence;
          const mediapipeFaceShapeMeasurements = analysisResults?.demographics?.faceShapeMeasurements;
          
          const existingFaceShape = demographics?.faceShape;
          const existingFaceShapeConfidence = demographics?.faceShapeConfidence;
          const existingFaceShapeMeasurements = demographics?.faceShapeMeasurements;

          const mergedDemographics = {
            ...detection,
            // ALWAYS use MediaPipe data if available, never let AI overwrite it
            faceShape: mediapipeFaceShape || existingFaceShape || detection.faceShape || null,
            faceShapeConfidence: mediapipeFaceShapeConfidence || existingFaceShapeConfidence || detection.faceShapeConfidence || null,
            faceShapeMeasurements: mediapipeFaceShapeMeasurements || existingFaceShapeMeasurements || null,
          };

          console.log('[ResultsPage] Demographics merge:', {
            mediapipeFaceShape,
            existingFaceShape,
            aiFaceShape: detection.faceShape,
            finalFaceShape: mergedDemographics.faceShape
          });

          setDemographics(mergedDemographics);
          setDemographicsStatus('success');
          setDemographicsError(null);

          if (
            user &&
            !profileUpdateRef.current &&
            (detection.ethnicity || detection.skinType)
          ) {
            try {
              await profileService.updateDemographics(user.id, {
                ethnicity: detection.ethnicity ?? null,
                skin_type: detection.skinType ?? null,
              });
              profileUpdateRef.current = true;
              await refreshProfile();
            } catch (updateError) {
              console.error('[ResultsPage] Failed to persist demographics to profile:', updateError);
            }
          }

          return detection;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Failed to detect demographics. Please try again.';
          setDemographicsStatus('error');
          setDemographicsError(message);
          return null;
        } finally {
          detectionPromiseRef.current = null;
        }
      })();

      detectionPromiseRef.current = detectionTask;
      return detectionTask;
    },
    [originalImageFile, demographics, demographicsStatus, user, refreshProfile]
  );

  // CRITICAL: Resolve face shape using centralized resolver to ensure consistency
  // This ensures ResultsPage always shows the same face shape as ReportDetail
  const resolvedDemographics = useMemo(() => {
    if (!analysisResults) return demographics;
    if (!demographics) return null;

    // Extract signature for fallback
    const { signature } = extractAnalysisFormat(analysisResults);

    // If demographics already has face shape, return as-is
    if (demographics.faceShape) return demographics;

    // If demographics doesn't have face shape but signature does, resolve it
    if (signature?.faceShape) {
      const resolved = resolveFaceShape({
        demographics: demographics,
        signature: signature,
        analysisData: analysisResults,
      });

      const merged = mergeFaceShapeIntoDemographics(demographics, resolved);

      console.log('[ResultsPage] Resolved face shape for display:', {
        demographicsFaceShape: demographics.faceShape,
        signatureFaceShape: signature.faceShape,
        resolvedFaceShape: resolved.faceShape,
        source: resolved.source,
      });

      return merged;
    }

    return demographics;
  }, [analysisResults, demographics]);

  const resultsWithDemographics = useMemo(() => {
    if (!analysisResults) {
      return null;
    }
    return resolvedDemographics ? { ...analysisResults, demographics: resolvedDemographics } : analysisResults;
  }, [analysisResults, resolvedDemographics]);

  const resultsForView = resultsWithDemographics ?? analysisResults;

  // Smart default: Show Glow Signature tab by default when it exists (ONLY ON INITIAL LOAD)
  // Removed auto-switch on tab change - users should be able to manually switch to Analysis tab
  useEffect(() => {
    if (resultsForView) {
      const { legacy, signature } = extractAnalysisFormat(resultsForView);
      // Only auto-switch if there's NO legacy data (signature-only reports)
      // AND we're on the initial Analysis tab
      if (!legacy && signature && activeTab === 'analysis') {
        // keep existing behavior but cast to satisfy TabType
        setActiveTab('analysis');
      }
    }
  }, [resultsForView, activeTab]); // ensure hook is type-safe

  const handleRetryDemographics = useCallback(() => {
    runDemographicDetection(true).catch(error => {
      console.error('[ResultsPage] Retry demographic detection failed:', error);
    });
  }, [runDemographicDetection]);

  // Reset save tracking when results change (new analysis)
  // CRITICAL: This effect detects when NEW results arrive and resets the save flag
  // It uses a ref to track previous results, ensuring the flag is only reset once per new analysis
  // The trick: we check if results changed AND if the ref hasn't been updated yet
  useEffect(() => {
    if (analysisResults && previousResultsRef.current !== analysisResults) {
      previousResultsRef.current = analysisResults;
      saveInitiatedRef.current = false;
      setSaved(Boolean(reportId));
      setSaveError(null);
      setDemographics(analysisResults.demographics ?? null);
      setDemographicsStatus(analysisResults.demographics ? 'success' : 'idle');
      setDemographicsError(null);
      detectionPromiseRef.current = null;
      profileUpdateRef.current = false;
      console.log('[ResultsPage] New results detected - reset state', {
        absScore: analysisResults.abs,
        reportId,
      });
    }
  }, [analysisResults, reportId]);

  useEffect(() => {
    if (analysisResults && originalImageFile && demographicsStatus === 'idle') {
      runDemographicDetection().catch(error => {
        console.error('[ResultsPage] Demographic detection failed:', error);
      });
    }
  }, [analysisResults, originalImageFile, demographicsStatus, runDemographicDetection]);
  
  // Transformation state
  const [showTransformation, setShowTransformation] = useState(false);
  const [transformationData, setTransformationData] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [creditsRemaining, setCreditsRemaining] = useState<number | null>(null);
  const [creditsUnlimited, setCreditsUnlimited] = useState(false);
  const previewDisabled = previewInBeta || isGenerating || (!creditsUnlimited && creditsRemaining === 0);

  useEffect(() => {
    console.log('[ResultsPage] useEffect for save triggered:', {
      user: !!user,
      analysisResults: !!analysisResults,
      saved,
      saving,
      saveInitiated: saveInitiatedRef.current,
      reportId: !!reportId,
    });
    // Auto-save/update results to database if user is logged in
    // CRITICAL FIX: Removed !reportId condition to allow updates when reportId exists
    // This ensures MediaPipe face shape data gets saved via UPDATE
    // Use saveInitiatedRef to prevent React StrictMode from causing duplicate saves
    if (user && analysisResults && !saved && !saving && !saveInitiatedRef.current) {
      saveInitiatedRef.current = true;
      console.log('[ResultsPage] Initiating save/update for analysis, reportId:', reportId || 'none');
      saveResults();
    }
  }, [user, analysisResults, saved, saving, reportId]);
  
  // Check credits on mount
  useEffect(() => {
    if (user) {
      checkTransformationCredits()
        .then(({ creditsRemaining, creditsUnlimited }) => {
          setCreditsRemaining(creditsRemaining);
          setCreditsUnlimited(creditsUnlimited);
        })
        .catch(error => {
          console.error('Failed to load credits:', error);
          setCreditsRemaining(0);
          setCreditsUnlimited(false);
        });
    } else {
      setCreditsRemaining(null);
      setCreditsUnlimited(false);
    }
  }, [user]);

  const saveResults = async () => {
    console.log('[ResultsPage] saveResults function entered.');
    if (!user || !analysisResults || saved || saving) return;

    setSaving(true);
    setSaveError(null);

    try {
      // Ensure demographics used for display are finalized before snapshot
      let finalDemographics: DemographicDetection | null = demographics;

      if (originalImageFile) {
        // If no demographics yet or still idle, force a run so saved report matches UI
        if (!finalDemographics || demographicsStatus === 'idle') {
          finalDemographics = await runDemographicDetection(true);
        } else if (detectionPromiseRef.current) {
          // Wait for any in-flight detection to complete
          finalDemographics = await detectionPromiseRef.current;
        }
      }

      // Merge with any existing analysisResults.demographics so we never lose MediaPipe face shape
      const mergedForSnapshot = mergeDemographicsCanonical(
        (analysisResults as any).demographics ?? null,
        finalDemographics ?? undefined
      );

      // Log the data just before saving
      console.log('[ResultsPage] Saving report with:', {
        reportId,
        finalDemographics,
        mergedForSnapshot,
        faceShape: mergedForSnapshot?.faceShape,
      });

      // Build canonical snapshot exactly matching what ResultsPage will show
      const snapshot = buildReportSnapshot({
        userId: user.id,
        analysis: analysisResults,
        demographics: mergedForSnapshot,
        playbook,
        imageUrl: remoteImageUrl ?? null,
        faceLandmarks: faceLandmarks ?? null,
      });

      // Derive scalar summary scores once from the canonical analysis (legacy path)
      const { legacy } = extractAnalysisFormatCanonical(snapshot.analysis);
      const overallScore = legacy?.abs ?? (analysisResults as any).abs ?? 0;
      const attractivenessScore = legacy?.sexualAppeal ?? (analysisResults as any).sexualAppeal ?? 0;
      const facialHarmony = legacy?.shortTerm ?? (analysisResults as any).shortTerm ?? 0;
      const skinQuality = legacy?.longTerm ?? (analysisResults as any).longTerm ?? 0;
      const percentile = legacy?.percentile ?? (analysisResults as any).percentile;

      // CRITICAL: Ensure signature analysis has faceShape field and demographics are saved
      // This ensures StyleIntelligenceHeader can access face shape from both signature and demographics
      const analysisDataToSave = {
        ...snapshot.analysis,
        ...(mergedForSnapshot ? { demographics: mergedForSnapshot } : {}),
      };

      // If signature analysis exists and we have face shape, add it to signature
      if (analysisDataToSave.signature && mergedForSnapshot?.faceShape) {
        analysisDataToSave.signature = {
          ...analysisDataToSave.signature,
          faceShape: mergedForSnapshot.faceShape,
        };
      }

      // CRITICAL FIX: If reportId exists, UPDATE instead of INSERT
      // This ensures MediaPipe face shape data gets saved to the database columns
      if (reportId) {
        console.log('[ResultsPage] Updating existing report:', reportId);
        const { data, error: updateError } = await reportsService.updateReport(reportId, user.id, {
          overall_score: overallScore,
          percentile,
          attractiveness_score: attractivenessScore,
          facial_harmony: facialHarmony,
          skin_quality: skinQuality,
          analysis_data: analysisDataToSave,
          playbook_data: snapshot.playbook,
          face_shape: snapshot.faceShape ?? undefined,
          face_shape_confidence: snapshot.faceShapeConfidence ?? undefined,
          face_shape_measurements: snapshot.faceShapeMeasurements ?? undefined,
          face_shape_landmarks: snapshot.faceShapeLandmarks ?? undefined,
        });

        if (updateError) {
          console.error('[ResultsPage] Failed to update report:', updateError);
          throw new Error(`Failed to update analysis results: ${updateError.message || 'Unknown error'}`);
        }

        console.log('[ResultsPage] Report updated with MediaPipe face shape:', {
          reportId,
          faceShape: snapshot.faceShape,
          confidence: snapshot.faceShapeConfidence,
        });
      } else {
        // No reportId exists - create new report (shouldn't happen in normal flow)
        console.log('[ResultsPage] Creating new report (unexpected path)');
        const { data, error: saveError } = await reportsService.saveReport(user.id, {
          overall_score: overallScore,
          percentile,
          attractiveness_score: attractivenessScore,
          facial_harmony: facialHarmony,
          skin_quality: skinQuality,
          analysis_data: analysisDataToSave,
          playbook_data: snapshot.playbook,
          image_url: snapshot.imageUrl ?? undefined,
          face_shape: snapshot.faceShape ?? undefined,
          face_shape_confidence: snapshot.faceShapeConfidence ?? undefined,
          face_shape_measurements: snapshot.faceShapeMeasurements ?? undefined,
          face_shape_landmarks: snapshot.faceShapeLandmarks ?? undefined,
        });

        if (saveError) {
          console.error('[ResultsPage] Failed to save report to database:', saveError);
          throw new Error(`Failed to save analysis results: ${saveError.message || 'Unknown error'}`);
        }

        if (data?.id) {
          setSavedReportId(data.id);
          setReportId(data.id);
          console.log('[ResultsPage] Report saved with canonical snapshot ID:', data.id);
        }
      }

      setSaved(true);
      console.log('[ResultsPage] Report save/update complete');
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to save analysis results';
      console.error('[ResultsPage] Failed to save report:', error);
      setSaveError(errorMessage);
    } finally {
      setSaving(false);
    }
  };
  
  const handleGenerateTransformation = async () => {
    if (!analysisResults || !originalImageFile) {
      alert('Missing required data. Please re-upload your image.');
      return;
    }

    // CRITICAL: Ensure report is saved before generating transformation
    if (!savedReportId) {
      alert('Please wait for your analysis to be saved before generating a transformation.');
      return;
    }

    setIsGenerating(true);

    try {
      // Pass savedReportId so transformation is linked to the report
      const result = await generateTransformation(
        originalImageFile,
        analysisResults,
        savedReportId
      );

      if (result.success) {
        setTransformationData(result);
        setShowTransformation(true);
        setCreditsRemaining(result.creditsRemaining ?? null);
        setCreditsUnlimited(Boolean(result.creditsUnlimited));
        console.log('[ResultsPage] Transformation generated and saved with reportId:', savedReportId);
      } else {
        alert(result.error || 'Failed to generate transformation');
      }
    } catch (error) {
      console.error('Transformation error:', error);
      alert('Failed to generate transformation. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  if (!resultsForView) {
    if (loadingReport) {
      return (
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
            <p className="text-neutral-600">Loading your analysis...</p>
          </div>
        </div>
      );
    }

    if (reportLoadError) {
      return (
        <div className="max-w-2xl mx-auto bg-red-50 border border-red-200 rounded-2xl p-6">
          <p className="text-red-900 font-semibold mb-3 text-lg">{reportLoadError}</p>
          <p className="text-sm text-neutral-700 mb-4">We couldn’t retrieve this report. Try running a new analysis.</p>
          <button
            onClick={() => navigate('/analysis')}
            className="px-4 py-2 bg-black text-white rounded-xl font-semibold shadow-soft-md hover:bg-neutral-900"
          >
            New Analysis
          </button>
        </div>
      );
    }

    return (
      <div className="max-w-2xl mx-auto bg-warning-50 border border-warning-200 rounded-2xl p-6">
        <p className="text-warning-900 font-semibold mb-3 text-lg">No results to display</p>
        <p className="text-sm text-neutral-700 mb-4">Start by uploading a photo.</p>
        <button
          onClick={() => navigate('/analysis')}
          className="px-4 py-2 bg-primary-600 text-white rounded-xl font-semibold shadow-soft-md hover:bg-primary-700"
        >
          New Analysis
        </button>
      </div>
    );
  }

  return (
    <div>
      {user && saveError && (
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm text-red-700">{saveError}</span>
            </div>
            <button
              onClick={() => setSaveError(null)}
              className="text-sm text-red-700 hover:text-red-800 underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {user && saved && !saveError && (
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="text-sm text-green-700">Analysis saved to your profile</span>
            </div>
            <button
              onClick={() => navigate('/profile')}
              className="text-sm text-green-700 hover:text-green-800 underline"
            >
              View Profile
            </button>
          </div>
        </div>
      )}

      {/* Original Image Display */}
      {previewImageUrl && resultsForView && (
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Image Display */}
            <div className="lg:col-span-1">
              <h3 className="text-lg font-normal text-black mb-4">Analysis Photo</h3>
              <ImageDisplay
                imageUrl={previewImageUrl}
                alt="Analysis photo"
                showControls={true}
              />
            </div>

            {/* Style Intelligence or Quick Stats */}
            <div className="lg:col-span-2">
              {(() => {
                const { legacy, signature } = extractAnalysisFormat(resultsForView);
                
                if (signature) {
                  // Show Style Intelligence Header for signature analysis
                  return (
                    <StyleIntelligenceHeader
                      signature={signature}
                      demographics={resolvedDemographics}
                    />
                  );
                }
                
                // Fallback to traditional score cards for legacy reports
                if (legacy) {
                  return (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="glass-card p-5">
                        <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Current Score</p>
                        <p className="text-3xl font-normal text-black">{(legacy.abs / 10).toFixed(1)}/10</p>
                        <p className="text-sm text-neutral-600 mt-1">{legacy.percentile}th percentile</p>
                      </div>
                      <div className="glass-card p-5">
                        <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Short-Term Potential</p>
                        <p className="text-3xl font-normal text-black">{(legacy.shortTerm / 10).toFixed(1)}/10</p>
                        <p className="text-sm text-neutral-600 mt-1">3-6 months</p>
                      </div>
                      <div className="glass-card p-5">
                        <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Max Potential</p>
                        <p className="text-3xl font-normal text-black">{(legacy.longTerm / 10).toFixed(1)}/10</p>
                        <p className="text-sm text-neutral-600 mt-1">6-12+ months</p>
                      </div>
                      <div className="glass-card p-5">
                        <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Weak Link</p>
                        <p className="text-lg font-normal text-black">{legacy.weakLink}</p>
                        <p className="text-sm text-neutral-600 mt-1">Focus area</p>
                      </div>
                    </div>
                  );
                }
                
                return null;
              })()}
            </div>
          </div>
        </div>
      )}

      {resultsForView && (demographicsStatus !== 'idle' || resolvedDemographics) && (
        <div className="max-w-7xl mx-auto px-6 pb-6">
          <DemographicsSummaryCard
            status={demographicsStatus}
            detection={resolvedDemographics}
            error={demographicsError}
            onRetry={originalImageFile ? handleRetryDemographics : undefined}
          />
          
          {/* Face Landmark Visualization Button */}
          {resolvedDemographics?.faceShape && faceLandmarks && faceLandmarks.length > 0 && previewImageUrl && (
            <div className="mt-4">
              <button
                onClick={() => setShowLandmarkViz(true)}
                className="glass-card px-6 py-4 w-full flex items-center justify-between hover:bg-sage-50/50 transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-sage-100 rounded-lg group-hover:bg-sage-200 transition-colors">
                    <Scan className="w-5 h-5 text-sage-700" />
                  </div>
                  <div className="text-left">
                    <h3 className="font-medium text-black">View Face Landmarks</h3>
                    <p className="text-sm text-neutral-600 mt-0.5">
                      {faceLandmarks.length} MediaPipe landmarks detected • {resolvedDemographics.faceShape.charAt(0).toUpperCase() + resolvedDemographics.faceShape.slice(1)} shape
                    </p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-neutral-400 group-hover:text-sage-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Landmark Visualization Modal */}
      {showLandmarkViz && faceLandmarks && previewImageUrl && (
        <LandmarkVisualization
          imageUrl={previewImageUrl}
          landmarks={faceLandmarks}
          faceShape={resolvedDemographics?.faceShape || undefined}
          onClose={() => setShowLandmarkViz(false)}
        />
      )}

      {/* Facial Aesthetic Journey Section */}
      {resultsForView && (() => {
        const { legacy, signature } = extractAnalysisFormat(resultsForView);
        return (
          <AestheticJourneySection
            results={legacy}
            signatureAnalysis={signature}
          />
        );
      })()}

      {!showTransformation && originalImageFile && resultsForView && (() => {
        const { legacy } = extractAnalysisFormat(resultsForView);
        return legacy ? (
        <div className="max-w-7xl mx-auto px-6 py-6 relative z-10">
          <div className="glass-card-sage p-8 mb-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="flex-1">
                <span className="inline-block px-3 py-1 bg-sage-100 text-white text-xs uppercase tracking-wider rounded-sm mb-3">
                  Transformation Preview
                </span>
                <h3 className="text-2xl sm:text-3xl font-normal text-black mb-3 tracking-tight">
                  Visualize Your Potential
                </h3>
                <p className="text-base text-neutral-600 leading-relaxed">
                  Generate a photorealistic preview showing how you'd look after implementing these improvements.
                </p>
              </div>
              
              <div className="flex flex-col items-start md:items-end gap-4">
                <button
                  onClick={previewInBeta ? undefined : handleGenerateTransformation}
                  disabled={previewDisabled}
                  title={previewInBeta ? 'Preview rendering is in limited release' : undefined}
                  className={`px-8 py-3 bg-black hover:bg-neutral-900 text-white font-normal rounded-sm transition-all duration-300 w-full md:w-auto ${previewDisabled ? 'opacity-60 cursor-not-allowed hover:bg-black' : ''}`}
                >
                  {previewInBeta
                    ? 'Preview in private beta'
                    : isGenerating
                      ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Generating (10-20s)
                        </span>
                      )
                      : !creditsUnlimited && creditsRemaining === 0
                        ? 'Daily Limit Reached'
                        : 'Generate Preview'}
                </button>
                
                <div className="text-sm text-neutral-600 min-h-[1.25rem] flex items-center text-left">
                  {previewInBeta ? (
                    <span className="flex items-start gap-2 text-neutral-600">
                      <Sparkles className="w-4 h-4 text-neutral-500 mt-0.5" />
                      <span>
                        We’re polishing this experience with a small pilot group. Thank you for your patience while we get it ready for you.
                      </span>
                    </span>
                  ) : creditsUnlimited ? (
                    <span>Unlimited development previews enabled</span>
                  ) : creditsRemaining !== null ? (
                    creditsRemaining > 0 ? (
                      <span>{creditsRemaining} {creditsRemaining === 1 ? 'credit' : 'credits'} remaining today</span>
                    ) : (
                      <span className="text-neutral-700">Upgrade to Premium for 50/day</span>
                    )
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
        ) : null;
      })()}
      
      {showTransformation && transformationData && (
        <TransformationView
          beforeImage={transformationData.originalImage}
          afterImage={transformationData.generatedImage}
          appliedImprovements={transformationData.appliedImprovements}
          onRegenerate={() => {
            setShowTransformation(false);
            setTransformationData(null);
          }}
        />
      )}
      
      {!showTransformation && (
        <>
          {/* Feature Tabs */}
          {resultsForView && (
            <div className="max-w-7xl mx-auto px-6 mb-8 relative z-10">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-2 flex flex-wrap gap-2"
              >
                {(() => {
                  const { signature } = extractAnalysisFormatCanonical(resultsForView);
                  return signature ? (
                    <TabButton active={activeTab === 'signature'} onClick={() => setActiveTab('signature')}>
                      Glow Signature
                    </TabButton>
                  ) : null;
                })()}
                <TabButton active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')}>
                  Analysis
                </TabButton>
                {/* Adaptive Playbook - Show for both legacy and signature analysis */}
                {(() => {
                  const { legacy, signature } = extractAnalysisFormatCanonical(resultsForView);
                  return (legacy || signature) ? (
                    <TabButton active={activeTab === 'playbook'} onClick={() => setActiveTab('playbook')}>
                      Adaptive Playbook
                    </TabButton>
                  ) : null;
                })()}
                <TabButton active={false} onClick={() => { setComingSoonFeature('Timeline Simulator'); setShowComingSoon(true); }} locked>
                  Timeline Simulator
                </TabButton>
                <TabButton active={false} onClick={() => { setComingSoonFeature('Product Marketplace'); setShowComingSoon(true); }} locked>
                  Products
                </TabButton>
                <TabButton active={false} onClick={() => { setComingSoonFeature('Community Hub'); setShowComingSoon(true); }} locked>
                  Community
                </TabButton>
                <TabButton active={false} onClick={() => { setComingSoonFeature('Aging Forecaster'); setShowComingSoon(true); }} locked>
                  Aging Forecast
                </TabButton>
              </motion.div>
            </div>
          )}

          {/* Tab Content */}
          {activeTab === 'analysis' && resultsForView && (() => {
            const { legacy, signature } = extractAnalysisFormat(resultsForView);
            
            if (legacy) {
              // Show InteractiveDashboard with all tabs (Overview/Roadmap/Analysis/Features)
              return <ResultsView results={legacy} onReset={() => navigate('/analysis')} />;
            } else if (signature) {
              // Fallback: If only signature data, show redirect message
              return (
                <div className="max-w-7xl mx-auto px-6 pb-12">
                  <div className="glass-card p-8">
                    <p className="text-center text-neutral-600">
                      View your signature analysis in the{' '}
                      <button 
                        onClick={() => setActiveTab('signature')} 
                        className="text-black underline font-medium hover:text-neutral-700 transition-colors"
                      >
                        Glow Signature
                      </button>{' '}
                      tab.
                    </p>
                  </div>
                </div>
              );
            }
            return null;
          })()}
          
          {activeTab === 'signature' && resultsForView && (() => {
            const { signature } = extractAnalysisFormat(resultsForView);
            if (signature) {
              return (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <SignatureResultsView 
                    analysis={signature} 
                    userImage={previewImageUrl || ''}
                  />
                </motion.div>
              );
            }
            return null;
          })()}
          
          {activeTab === 'playbook' && playbook && resultsForView && (() => {
            const { legacy, signature } = extractAnalysisFormatCanonical(resultsForView);

            if (legacy || signature) {
              return (
                <div className="max-w-7xl mx-auto px-6 pb-12">
                  <AdaptivePlaybookPanel playbook={playbook} reportId={savedReportId || undefined} />
                </div>
              );
            }
            return null;
          })()}
        </>
      )}

      <ComingSoonModal 
        isOpen={showComingSoon} 
        onClose={() => setShowComingSoon(false)} 
        featureName={comingSoonFeature}
      />
    </div>
  );
}

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  locked?: boolean;
}

function TabButton({ active, onClick, children, locked }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-sm text-sm font-normal transition-all flex items-center gap-2 ${
        active
          ? 'bg-black text-white'
          : locked
          ? 'bg-transparent text-neutral-400 hover:bg-sage-50 cursor-pointer'
          : 'bg-transparent text-neutral-600 hover:bg-sage-50'
      }`}
    >
      {children}
      {locked && <span className="text-xs opacity-60">🔒</span>}
    </button>
  );
}

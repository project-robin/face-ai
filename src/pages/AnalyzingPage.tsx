import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Gauge, Loader2, Ruler, Sparkle, Sparkles, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { analyzeImage, checkImageQuality } from '../services/geminiService';
import { getFaceData } from '../services/faceShapeService';
import { getAnalysisErrorMessage, logError } from '../utils/errorHandler';
import { useAuth } from '../contexts/AuthContext';
import { profileService } from '../services/supabaseClient';

interface AnalyzingLocationState {
  file?: File;
  qualityWarnings?: string[];
}

export function AnalyzingPage() {
  const location = useLocation();
  const locationState = (location.state as AnalyzingLocationState | undefined) ?? {};
  const navigate = useNavigate();
  const file: File | undefined = locationState.file;
  const { user, profile, refreshProfile } = useAuth();
  const [activeStage, setActiveStage] = useState(0);
  const [marqueeIndex, setMarqueeIndex] = useState(0);
  const stageTimeoutsRef = useRef<number[]>([]);
  const marqueeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    let analysisStarted = false;

    async function run() {
      // CRITICAL: Validate file freshness to prevent stale data from previous navigation
      if (!file || analysisStarted || !(file instanceof File)) {
        if (!file) {
          console.warn('[AnalyzingPage] No file provided, redirecting to analysis');
          navigate('/analysis', { replace: true });
        }
        return;
      }
      analysisStarted = true;

      try {
        setActiveStage(0);

        // Step 1: Quality check
        const quality = await checkImageQuality(file);
        if (!quality.valid) {
          const errorMsg = quality.reason || 'Image failed quality checks.';
          logError('AnalyzingPage:QualityCheck', { reason: quality.reason });
          if (!cancelled) {
            navigate('/analysis', {
              replace: true,
              state: { error: getAnalysisErrorMessage({ code: 'QUALITY_CHECK_FAILED', message: errorMsg }) },
            });
          }
          return;
        }

        if (quality.warnings?.length) {
          console.warn('[AnalyzingPage] Proceeding with quality warnings:', quality.warnings);
        }

        // Step 2: Trigger staged animation while analysis runs server-side
        const stageSequence = [1, 2, 3, 4];
        stageSequence.forEach((stage, idx) => {
          const timeoutId = window.setTimeout(() => {
            setActiveStage(prev => (prev < stage ? stage : prev));
          }, (idx + 1) * 1200);
          stageTimeoutsRef.current.push(timeoutId);
        });

        // Step 3: Run server-side analysis (includes MediaPipe processing)
        const faceData = await getFaceData(file);
        const { reportId, imageUrl, analysis } = await analyzeImage(file, profile, faceData);
        console.log('[AnalyzingPage] Analysis successful:', {
          reportId,
          absScore: analysis?.abs,
          percentile: analysis?.percentile,
          featuresCount: analysis?.features?.length,
          hasDemographics: !!analysis?.demographics,
          hasFaceGeometry: !!(analysis as any)?.faceGeometry
        });

        // Persist analysis data to user profile
        if (analysis?.demographics && user) {
          try {
            await profileService.updateAnalysisData(user.id, {
              face_shape: analysis.demographics.faceShape,
              skin_tone: analysis.demographics.skinTone,
              skin_undertone: analysis.demographics.skinUndertone,
            });
            await refreshProfile();
            console.log('[AnalyzingPage] User profile updated with analysis data.');
          } catch (error) {
            console.error('[AnalyzingPage] Failed to update profile with analysis data:', error);
            // Non-critical error, so we don't block navigation
          }
        }

        // Step 4: Extract landmarks from server-provided faceGeometry
        const faceGeometry = (analysis as any)?.faceGeometry;
        const faceLandmarks = faceGeometry?.landmarks478 || null;
        
        if (faceGeometry) {
          console.log('[AnalyzingPage] Server-provided face geometry:', {
            confidence: faceGeometry.confidence,
            landmarksCount: faceGeometry.landmarks478?.length,
            processingTimeMs: faceGeometry.processingTimeMs
          });
        }

        stageTimeoutsRef.current.forEach(timeoutId => window.clearTimeout(timeoutId));
        stageTimeoutsRef.current = [];
        setActiveStage(stageSequence[stageSequence.length - 1]);

        // Step 5: Persist report reference for recovery
        try {
          sessionStorage.setItem(
            'facescient:lastReport',
            JSON.stringify({ reportId, createdAt: new Date().toISOString(), imageUrl })
          );
        } catch (storageError) {
          console.warn('[AnalyzingPage] Failed to persist last report id:', storageError);
        }

        // Step 6: Navigate to results with analysis data and original image
        if (!cancelled) {
          navigate('/results', {
            replace: true,
            state: { 
              results: analysis, 
              originalImage: file, 
              reportId, 
              imageUrl,
              faceLandmarks  // Pass 478 landmarks from server-provided geometry
            },
          });
        }
      } catch (err) {
        logError('AnalyzingPage:Analysis', err);
        const userFriendlyMessage = getAnalysisErrorMessage(err);
        stageTimeoutsRef.current.forEach(timeoutId => window.clearTimeout(timeoutId));
        stageTimeoutsRef.current = [];
        if (!cancelled) {
          navigate('/analysis', { replace: true, state: { error: userFriendlyMessage } });
        }
      }
    }

    run();
    return () => {
      cancelled = true;
      analysisStarted = false;
      
      // Cleanup: Clear navigation state to prevent stale data on next navigation
      // This fixes the issue where navigating from homepage without refresh causes errors
      if (location.state) {
        window.history.replaceState({}, document.title);
      }
    };
  }, [file, navigate, location.state]);

  useEffect(() => {
    marqueeTimerRef.current = window.setInterval(() => {
      setMarqueeIndex(prev => (prev + 1) % marqueeMessages.length);
    }, 2600);

    return () => {
      if (marqueeTimerRef.current) {
        window.clearInterval(marqueeTimerRef.current);
      }
      stageTimeoutsRef.current.forEach(timeoutId => window.clearTimeout(timeoutId));
      stageTimeoutsRef.current = [];
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-liquid px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="max-w-4xl w-full glass-card p-10 md:p-14 space-y-10"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-neutral-500">Live analysis</p>
            <h2 className="text-4xl md:text-5xl font-normal text-black mt-2 tracking-tight">
              Building your facial intelligence report
            </h2>
          </div>
          <div className="flex items-center gap-3 px-6 py-3 glass-card-sage/70 rounded-full">
            <Loader2 className="w-5 h-5 text-black animate-spin" />
            <span className="text-sm text-black/80">Staying in sync…</span>
          </div>
        </div>

        <div className="space-y-6">
          {analyzingSteps.map((step, index) => {
            const isActive = index === activeStage;
            const isComplete = index < activeStage;
            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`flex items-start gap-4 rounded-lg px-5 py-4 transition-all ${
                  isActive
                    ? 'bg-sage-50/80 border border-sage-200/60'
                    : isComplete
                    ? 'bg-white border border-transparent opacity-95'
                    : 'bg-white/60 border border-transparent opacity-85'
                }`}
              >
                <div
                  className={`mt-1 w-3 h-3 rounded-full ${
                    isComplete ? 'bg-black' : isActive ? 'bg-black/80 animate-pulse' : 'bg-neutral-300'
                  }`}
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <step.icon
                      className={`w-5 h-5 ${isActive || isComplete ? 'text-black' : 'text-neutral-400'}`}
                    />
                    <h3 className={`text-base font-medium ${isActive ? 'text-black' : 'text-neutral-600'}`}>
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-sm text-neutral-500 mt-2 leading-relaxed">{step.caption}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="relative overflow-hidden rounded-xl bg-black text-white px-8 py-6">
          <motion.div
            key={marqueeIndex}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-3"
          >
            <Sparkle className="w-5 h-5 text-sage-200" />
            <p className="text-sm md:text-base font-light tracking-wide">{marqueeMessages[marqueeIndex]}</p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

const analyzingSteps = [
  {
    id: 'quality',
    title: 'Calibrating image fidelity',
    caption: 'Balancing exposure, focus, and framing before measurements begin.',
    icon: Sparkles,
  },
  {
    id: 'prep',
    title: 'Optimizing analysis canvas',
    caption: 'Stripping EXIF data, normalizing tones, and preparing the pixel grid.',
    icon: Loader2,
  },
  {
    id: 'landmarks',
    title: 'Mapping 120+ facial landmarks',
    caption: 'Locating craniofacial anchor points that drive the proportion scores.',
    icon: Ruler,
  },
  {
    id: 'metrics',
    title: 'Scoring symmetry & proportions',
    caption: 'Comparing measurements against Farkas & Powell cephalometric standards.',
    icon: Gauge,
  },
  {
    id: 'demographics',
    title: 'Synthesizing phenotype profile',
    caption: 'Estimating skin type, face shape, and hair type with confidence scoring.',
    icon: Zap,
  },
];

const marqueeMessages = [
  'Quality screening catches 94% of lighting issues before the scoring engine begins.',
  'Landmark detection references the Farkas (1994) craniofacial dataset for proportion benchmarks.',
  'We inspect brow-to-eye symmetry, nasal deviation, canthal tilt, and 15+ key markers.',
  'Skin health scoring evaluates texture, clarity, and tone against dermatology baselines.',
  'Phenotype synthesis captures Fitzpatrick type, face shape geometry, and hair type confidence.',
];
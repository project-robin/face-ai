import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Sparkles, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { analyzeImage, checkImageQuality } from '../services/geminiService';
import { getAnalysisErrorMessage, logError } from '../utils/errorHandler';

interface AnalyzingLocationState {
  file?: File;
  qualityWarnings?: string[];
}

export function AnalyzingPage() {
  const location = useLocation<AnalyzingLocationState>();
  const navigate = useNavigate();
  const file: File | undefined = location.state?.file;

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!file) {
        navigate('/analysis', { replace: true });
        return;
      }
      try {
        // Step 1: Quality check
        const quality = await checkImageQuality(file);
        if (!quality.valid) {
          const errorMsg = quality.reason || 'Image failed quality checks.';
          logError('AnalyzingPage:QualityCheck', { reason: quality.reason });
          if (!cancelled) {
            navigate('/analysis', {
              replace: true,
              state: { error: getAnalysisErrorMessage({ code: 'QUALITY_CHECK_FAILED', message: errorMsg }) }
            });
          }
          return;
        }

        if (quality.warnings?.length) {
          console.warn('[AnalyzingPage] Proceeding with quality warnings:', quality.warnings);
        }

        // Step 2: Perform analysis
        const result = await analyzeImage(file);
        console.log('[AnalyzingPage] Analysis successful:', {
          hasResult: !!result,
          absScore: result?.abs,
          percentile: result?.percentile,
          featuresCount: result?.features?.length
        });

        // Step 3: Navigate to results with both data and original image
        if (!cancelled) {
          console.log('[AnalyzingPage] Navigating to results with data and original image');
          navigate('/results', { replace: true, state: { results: result, originalImage: file } });
        }
      } catch (err) {
        // Enhanced error handling with user-friendly messages
        logError('AnalyzingPage:Analysis', err);
        const userFriendlyMessage = getAnalysisErrorMessage(err);
        if (!cancelled) {
          navigate('/analysis', { replace: true, state: { error: userFriendlyMessage } });
        }
      }
    }
    run();
    return () => { cancelled = true; };
  }, [file, navigate]);

  const steps = [
    { icon: Sparkles, text: "Detecting facial landmarks", delay: 0 },
    { icon: Zap, text: "Measuring proportions", delay: 0.2 },
    { icon: Sparkles, text: "Computing aesthetic scores", delay: 0.4 },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-screen py-26">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="text-center space-y-12 max-w-2xl px-6"
      >
        {/* Minimal spinner */}
        <div className="flex justify-center">
          <Loader2 className="w-16 h-16 text-black animate-spin" />
        </div>
        
        {/* Heading */}
        <div className="space-y-4">
          <h2 className="text-4xl sm:text-5xl font-normal text-black tracking-tight">
            Analyzing
          </h2>
          <p className="text-base text-neutral-600">
            Processing 15+ aesthetic measurements with scientific precision
          </p>
        </div>
        
        {/* Status steps - minimal */}
        <div className="space-y-3">
          {steps.map((step, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 + step.delay }}
              className="flex items-center justify-center gap-3 text-neutral-600"
            >
              <div className="w-1.5 h-1.5 bg-black rounded-full" />
              <span className="text-sm font-normal">{step.text}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
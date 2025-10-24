import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Sparkles, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { analyzeImage, checkImageQuality } from '../services/geminiService';

export function AnalyzingPage() {
  const location = useLocation() as any;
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
        const quality = await checkImageQuality(file);
        if (!quality.valid) {
          if (!cancelled) navigate('/analysis', { replace: true, state: { error: quality.reason || 'Image failed quality checks.' } });
          return;
        }
        const result = await analyzeImage(file);
        console.log('[AnalyzingPage] Received result from Gemini API:', {
          hasResult: !!result,
          absScore: result?.abs,
          percentile: result?.percentile,
          featuresCount: result?.features?.length
        });
        if (!cancelled) {
          console.log('[AnalyzingPage] Navigating to results with data');
          navigate('/results', { replace: true, state: { results: result, originalImage: file } });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Analysis failed.';
        if (!cancelled) navigate('/analysis', { replace: true, state: { error: msg } });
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
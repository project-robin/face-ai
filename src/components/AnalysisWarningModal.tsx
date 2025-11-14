import { motion, AnimatePresence } from 'framer-motion';

interface AnalysisWarningModalProps {
  open: boolean;
  onContinue: () => void;
  onBack: () => void;
}

export function AnalysisWarningModal({ open, onContinue, onBack }: AnalysisWarningModalProps) {
  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-md px-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.95 }}
          transition={{ type: 'spring', duration: 0.45 }}
          className="glass-card max-w-xl w-full p-8 md:p-10 relative"
          onClick={event => event.stopPropagation()}
        >
          <div className="space-y-5 text-center">
            <p className="text-sm uppercase tracking-[0.3em] text-neutral-500">Before you continue</p>
            <h2 className="text-2xl md:text-3xl font-normal text-black tracking-tight">
              Analysis contains in-depth facial scoring
            </h2>
            <p className="text-sm md:text-base text-neutral-600 leading-relaxed">
              This section shares scientific measurements, percentile rankings, and granular commentary about your facial
              structure based on the photo you provided. Some people find the level of detail overwhelming or overly clinical.
            </p>
            <p className="text-sm md:text-base text-neutral-600 leading-relaxed">
              If you prefer, you can skip this view and explore summaries or other features instead. You can always revisit the
              analysis later.
            </p>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <button
              onClick={onBack}
              className="w-full px-5 py-3 rounded-sm border border-neutral-300 text-neutral-700 hover:bg-neutral-100 transition-colors"
            >
              Back
            </button>
            <button
              onClick={onContinue}
              className="w-full px-5 py-3 rounded-sm bg-black text-white hover:bg-neutral-900 transition-colors"
            >
              Continue to Analysis
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

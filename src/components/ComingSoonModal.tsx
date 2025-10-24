import { motion, AnimatePresence } from 'framer-motion';
import { Lock, X } from 'lucide-react';

interface ComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName: string;
}

export function ComingSoonModal({ isOpen, onClose, featureName }: ComingSoonModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="glass-card p-8 md:p-12 max-w-md w-full relative"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-neutral-600 hover:text-black transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-center">
            <div className="mx-auto w-16 h-16 bg-sage-50 rounded-full flex items-center justify-center mb-6">
              <Lock className="w-8 h-8 text-neutral-700" />
            </div>

            <h3 className="text-2xl font-normal text-black mb-3 tracking-tight">
              Coming Soon
            </h3>

            <p className="text-base text-neutral-600 mb-2">
              <span className="font-medium text-black">{featureName}</span> is currently under development.
            </p>

            <p className="text-sm text-neutral-600 mb-8">
              We're working hard to bring you this exciting feature. Stay tuned for updates!
            </p>

            <button
              onClick={onClose}
              className="w-full px-6 py-3 bg-black text-white rounded-sm hover:bg-neutral-900 transition-all font-normal"
            >
              Got it
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

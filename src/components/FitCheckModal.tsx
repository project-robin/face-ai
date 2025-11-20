/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { XIcon } from './icons';
import { AnimatePresence, motion } from 'framer-motion';

interface FitCheckModalProps {
  isOpen: boolean;
  onClose: () => void;
  fitCheckResult: string | null;
  isLoading: boolean;
}

const FitCheckModal: React.FC<FitCheckModalProps> = ({ isOpen, onClose, fitCheckResult, isLoading }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-xl"
          >
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-2xl font-serif tracking-wider text-gray-800">Fit Check Analysis</h2>
              <button onClick={onClose} className="p-1 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-800">
                <XIcon className="w-6 h-6"/>
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <p className="text-lg font-serif text-gray-700 mt-4 text-center px-4">Analyzing fit...</p>
                </div>
              ) : (
                <p className="text-gray-700 whitespace-pre-wrap">{fitCheckResult}</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default FitCheckModal;

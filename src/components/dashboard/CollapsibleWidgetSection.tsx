import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface CollapsibleWidgetSectionProps {
  title: string;
  icon: React.ReactNode;
  preview?: React.ReactNode;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  badge?: string;
}

export function CollapsibleWidgetSection({
  title,
  icon,
  preview,
  children,
  defaultExpanded = false,
  badge
}: CollapsibleWidgetSectionProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card overflow-hidden"
    >
      {/* Header - Always Visible */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 md:p-6 flex items-center justify-between hover:bg-white/50 transition-all duration-300 group focus-ring"
        aria-expanded={isExpanded}
        aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${title}`}
      >
        <div className="flex items-center gap-3 md:gap-4 flex-1">
          <div className="w-10 h-10 md:w-12 md:h-12 bg-sage-50 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-sage-100/30 transition-colors">
            {icon}
          </div>
          <div className="flex-1 text-left">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-base md:text-lg font-normal text-black tracking-tight">
                {title}
              </h3>
              {badge && (
                <span className="text-xs px-2 py-0.5 bg-sage-100/20 text-sage-100 rounded-full">
                  {badge}
                </span>
              )}
            </div>
            {!isExpanded && preview && (
              <div className="text-sm text-neutral-600">
                {preview}
              </div>
            )}
          </div>
        </div>
        
        <div className="ml-4 flex-shrink-0">
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.3 }}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-neutral-100 group-hover:bg-neutral-200 transition-colors"
          >
            <ChevronDown className="w-5 h-5 text-neutral-600" />
          </motion.div>
        </div>
      </button>

      {/* Expandable Content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 md:px-6 md:pb-6 pt-2 border-t border-neutral-200/50">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

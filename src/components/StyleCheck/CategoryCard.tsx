import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, BookOpen, CheckCircle, AlertCircle } from 'lucide-react';
import { useState } from 'react';

interface Citation {
  source: string;
  category: string;
  excerpt: string;
  relevanceScore: number;
}

interface Recommendation {
  current: string;
  suggestion: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  citation: Citation;
  citationValidated: boolean;
}

interface CategoryCardProps {
  category: 'hairstyle' | 'clothing' | 'accessories' | 'color';
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  recommendations: Recommendation[];
  defaultExpanded?: boolean;
}

export function CategoryCard({
  category,
  title,
  icon: Icon,
  recommendations,
  defaultExpanded = false
}: CategoryCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  
  const hasRecommendations = recommendations.length > 0;
  const highPriorityCount = recommendations.filter(r => r.priority === 'high').length;
  
  const colorSchemes = {
    hairstyle: {
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      text: 'text-purple-700',
      icon: 'text-purple-600',
      badge: 'bg-purple-100 text-purple-700'
    },
    clothing: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-700',
      icon: 'text-blue-600',
      badge: 'bg-blue-100 text-blue-700'
    },
    accessories: {
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      text: 'text-amber-700',
      icon: 'text-amber-600',
      badge: 'bg-amber-100 text-amber-700'
    },
    color: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      text: 'text-green-700',
      icon: 'text-green-600',
      badge: 'bg-green-100 text-green-700'
    }
  };
  
  const colors = colorSchemes[category];
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  return (
    <motion.div
      initial={prefersReducedMotion ? {} : { opacity: 0, y: 20 }}
      animate={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
      transition={{ duration: 0.2 }}
      className={`glass-card border-2 ${colors.border} ${colors.bg} hover:shadow-soft-lg transition-all cursor-pointer`}
      onClick={() => hasRecommendations && setIsExpanded(!isExpanded)}
    >
      <div className="p-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl ${colors.bg} flex items-center justify-center`}>
            <Icon className={`w-6 h-6 ${colors.icon}`} />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-neutral-800">{title}</h3>
            {hasRecommendations ? (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm text-neutral-600">
                  {recommendations.length} {recommendations.length === 1 ? 'suggestion' : 'suggestions'}
                </span>
                {highPriorityCount > 0 && (
                  <span className={`text-xs px-2 py-0.5 rounded-full ${colors.badge}`}>
                    {highPriorityCount} priority
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1 mt-1">
                <CheckCircle className="w-4 h-4 text-success-600" />
                <span className="text-sm text-success-600">Looking great!</span>
              </div>
            )}
          </div>
        </div>
        {hasRecommendations && (
          <motion.div animate={prefersReducedMotion ? {} : { rotate: isExpanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown className="w-5 h-5 text-neutral-400" />
          </motion.div>
        )}
      </div>
      <AnimatePresence>
        {isExpanded && hasRecommendations && (
          <motion.div
            initial={prefersReducedMotion ? {} : { height: 0, opacity: 0 }}
            animate={prefersReducedMotion ? {} : { height: 'auto', opacity: 1 }}
            exit={prefersReducedMotion ? {} : { height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6 space-y-4 border-t border-neutral-100 pt-4">
              {recommendations.map((rec, index) => (
                <RecommendationItem key={index} recommendation={rec} index={index} categoryColors={colors} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function RecommendationItem({ recommendation, index, categoryColors }: { recommendation: Recommendation; index: number; categoryColors: any; }) {
  const [showCitation, setShowCitation] = useState(false);
  const priorityColors = { high: 'border-l-error-500', medium: 'border-l-warning-500', low: 'border-l-success-500' };
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  return (
    <motion.div
      initial={prefersReducedMotion ? {} : { opacity: 0, x: -10 }}
      animate={prefersReducedMotion ? {} : { opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`p-4 bg-white/60 rounded-lg border-l-4 ${priorityColors[recommendation.priority]} hover:bg-white/80 transition-colors`}
    >
      <div className="mb-2">
        <span className="text-xs font-medium text-neutral-500 uppercase tracking-wide">Current</span>
        <p className="text-sm text-neutral-700 mt-1">{recommendation.current}</p>
      </div>
      <div className="mb-2">
        <span className="text-xs font-medium text-neutral-500 uppercase tracking-wide">Suggestion</span>
        <p className="text-sm font-medium text-neutral-900 mt-1">{recommendation.suggestion}</p>
      </div>
      <div className="mb-3">
        <span className="text-xs font-medium text-neutral-500 uppercase tracking-wide">Why this works</span>
        <p className="text-sm text-neutral-600 mt-1">{recommendation.reason}</p>
      </div>
      <div className="pt-3 border-t border-neutral-200">
        <button onClick={(e) => { e.stopPropagation(); setShowCitation(!showCitation); }} className="flex items-center gap-2 text-xs text-neutral-600 hover:text-neutral-900 transition-colors">
          <BookOpen className="w-3.5 h-3.5" />
          <span className="font-medium">Based on: {recommendation.citation.source}</span>
          {!recommendation.citationValidated && <AlertCircle className="w-3 h-3 text-warning-600" title="Citation may be approximate" />}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showCitation ? 'rotate-180' : ''}`} />
        </button>
        <AnimatePresence>
          {showCitation && (
            <motion.div initial={prefersReducedMotion ? {} : { height: 0, opacity: 0 }} animate={prefersReducedMotion ? {} : { height: 'auto', opacity: 1 }} exit={prefersReducedMotion ? {} : { height: 0, opacity: 0 }} className="mt-2 p-3 bg-neutral-50 rounded text-xs text-neutral-600 font-mono overflow-hidden">
              {recommendation.citation.excerpt ? recommendation.citation.excerpt.substring(0, 200) + '...' : 'No excerpt available'}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

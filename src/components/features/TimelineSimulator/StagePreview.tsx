import { motion } from 'framer-motion';
import { CircularProgress } from '../../infographics/CircularProgress';
import { CheckCircle } from 'lucide-react';

interface StagePreviewProps {
  stage: {
    stage: string;
    projected_score: number;
    improvements_applied: string[];
    habit_correlation: Record<string, number>;
  };
}

export function StagePreview({ stage }: StagePreviewProps) {
  const stageNames = {
    week1: 'Week 1 Projection',
    month1: '1 Month Projection',
    month3: '3 Month Projection',
    month6: '6 Month Projection'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="feature-card-glass p-6 md:p-8"
    >
      <h3 className="text-h3 font-normal text-black mb-6">{stageNames[stage.stage as keyof typeof stageNames]}</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Score Display */}
        <div className="flex justify-center">
          <CircularProgress
            score={Math.min(stage.projected_score * 10, 100)}
            size={200}
            label={`${stage.projected_score.toFixed(1)}/10`}
            subtitle="Projected Score"
            color="#059669"
          />
        </div>

        {/* Improvements */}
        <div>
          <p className="text-sm font-normal text-neutral-600 uppercase tracking-wide mb-4">Key Improvements</p>
          <div className="space-y-3">
            {stage.improvements_applied.length > 0 ? (
              stage.improvements_applied.map((improvement, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="flex items-start gap-3 p-3 bg-sage-50 rounded-lg border border-sage-100"
                >
                  <CheckCircle className="w-5 h-5 text-sage-600 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-neutral-700">{improvement}</span>
                </motion.div>
              ))
            ) : (
              <p className="text-sm text-neutral-500">No improvements projected yet</p>
            )}
          </div>

          {/* Habit Correlation */}
          {Object.keys(stage.habit_correlation).length > 0 && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <p className="text-sm font-normal text-neutral-600 uppercase tracking-wide mb-3">Habit Impact</p>
              <div className="space-y-2">
                {Object.entries(stage.habit_correlation).map(([habit, impact]) => (
                  <div key={habit} className="flex justify-between items-center text-sm">
                    <span className="text-neutral-700 capitalize">{habit}</span>
                    <span className="font-medium text-sage-600">+{(impact * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

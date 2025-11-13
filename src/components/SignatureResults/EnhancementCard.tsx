import { motion } from 'framer-motion';
import { Enhancement } from '../../types/signature';

interface EnhancementCardProps {
  enhancement: Enhancement;
}

export function EnhancementCard({ enhancement }: EnhancementCardProps) {
  const impactConfig = {
    subtle: { icon: '●', color: 'text-sage-100', label: 'Subtle refinement', bgColor: 'glass-card-sage' },
    moderate: { icon: '●', color: 'text-sage-100', label: 'Noticeable improvement', bgColor: 'glass-card-sage' },
    significant: { icon: '●', color: 'text-neutral-600', label: 'Major transformation', bgColor: 'glass-card-sage' }
  };

  // Defensive check for expectedImpact - fallback to 'moderate' if invalid/missing
  const validImpactLevels = ['subtle', 'moderate', 'significant'];
  const expectedImpact = validImpactLevels.includes(enhancement.expectedImpact)
    ? enhancement.expectedImpact
    : 'moderate';

  const config = impactConfig[expectedImpact];

  return (
    <motion.div
      initial={{ opacity: 0, x: -20, y: 10 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      whileHover={{ y: -2, scale: 1.005 }}
      className="glass-card p-4 sm:p-5 md:p-6 relative group transition-all duration-300"
    >
      <div className="flex items-start gap-3 sm:gap-4 md:gap-5 relative z-10">
        <motion.div
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.05 }}
          className="w-10 h-10 md:w-12 md:h-12 bg-sage-50 rounded-full flex items-center justify-center flex-shrink-0"
        >
          <span className="text-xl sm:text-2xl md:text-3xl">{config.icon}</span>
        </motion.div>

        <div className="flex-1 space-y-4">
          {/* Header */}
          <div>
            <h3 className="text-base sm:text-lg md:text-xl font-normal text-black mb-1 md:mb-2 tracking-tight">
              {enhancement.area}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">{enhancement.currentState}</p>
          </div>

          {/* Opportunity */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className={`${config.bgColor} p-3 sm:p-4`}
          >
            <div className="text-sm font-normal text-black flex items-start gap-2">
              <div className="w-4 h-4 sm:w-5 sm:h-5 bg-sage-100 rounded-full flex-shrink-0 mt-0.5"></div>
              <span>{enhancement.opportunity}</span>
            </div>
          </motion.div>

          {/* Actions */}
          <div className="space-y-3 md:space-y-4">
            <p className="text-[10px] md:text-xs font-normal text-neutral-500 uppercase tracking-wider">Action Steps</p>
            <div className="space-y-2 md:space-y-3">
              {enhancement.actions.map((action, idx) => {
                // Defensive check for action.impact - fallback to 'moderate' if invalid/missing
                const actionImpact = validImpactLevels.includes(action.impact)
                  ? action.impact
                  : 'moderate';
                const actionConfig = impactConfig[actionImpact];
                return (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="flex items-start gap-2 sm:gap-3 group/action"
                  >
                    <div className="w-5 h-5 sm:w-6 sm:h-6 bg-sage-50 rounded-sm flex items-center justify-center text-xs font-normal text-black flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <p className="text-xs sm:text-sm text-black leading-relaxed">
                        {action.action}
                      </p>
                      <div className="flex flex-wrap gap-2 md:gap-3 mt-1 md:mt-1.5 text-[10px] md:text-xs">
                        <span className="text-neutral-600 flex items-center gap-1">
                          <div className="w-3 h-3 bg-neutral-400 rounded-full"></div>
                          {action.timeframe}
                        </span>
                        <span className={`font-normal ${actionConfig.color} flex items-center gap-1`}>
                          <span>{actionConfig.icon}</span>
                          {actionConfig.label}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

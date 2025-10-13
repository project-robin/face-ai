import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface ComparisonData {
  label: string;
  current: number;
  potential: number;
  max: number;
}

interface ComparisonChartProps {
  data: ComparisonData[];
}

export function ComparisonChart({ data }: ComparisonChartProps) {
  const getTrendIcon = (current: number, potential: number) => {
    const diff = potential - current;
    if (diff > 5) return <TrendingUp className="w-4 h-4 text-emerald-600" />;
    if (diff < -5) return <TrendingDown className="w-4 h-4 text-red-600" />;
    return <Minus className="w-4 h-4 text-neutral-400" />;
  };

  const getTrendColor = (current: number, potential: number) => {
    const diff = potential - current;
    if (diff > 5) return 'text-emerald-600';
    if (diff < -5) return 'text-red-600';
    return 'text-neutral-600';
  };

  return (
    <div className="space-y-6">
      {data.map((item, index) => {
        const currentPercent = (item.current / item.max) * 100;
        const potentialPercent = (item.potential / item.max) * 100;
        const improvement = item.potential - item.current;

        return (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1, duration: 0.5 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-neutral-800">
                  {item.label}
                </span>
                {getTrendIcon(item.current, item.potential)}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-neutral-500">
                  Current: {item.current}
                </span>
                <span className={`text-xs font-semibold ${getTrendColor(item.current, item.potential)}`}>
                  Potential: {item.potential} (+{improvement})
                </span>
              </div>
            </div>

            <div className="relative h-8 bg-neutral-100 rounded-full overflow-hidden">
              {/* Potential bar (background) */}
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${potentialPercent}%` }}
                transition={{ delay: index * 0.1 + 0.2, duration: 0.8, ease: 'easeOut' }}
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-200 to-purple-200 rounded-full"
              />
              
              {/* Current bar (foreground) */}
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${currentPercent}%` }}
                transition={{ delay: index * 0.1 + 0.4, duration: 0.8, ease: 'easeOut' }}
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full shadow-lg"
              />

              {/* Score labels inside bars */}
              <div className="absolute inset-0 flex items-center justify-between px-4">
                {currentPercent > 15 && (
                  <span className="text-xs font-bold text-white z-10">
                    {item.current}
                  </span>
                )}
                {potentialPercent > 80 && (
                  <span className="text-xs font-semibold text-purple-700">
                    {item.potential}
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

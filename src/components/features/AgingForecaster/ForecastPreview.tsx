import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface ForecastPreviewProps {
  forecast: {
    baseline_metrics: Record<string, number>;
    projected_metrics: Record<string, number>;
    forecast_years: number;
  };
}

export function ForecastPreview({ forecast }: ForecastPreviewProps) {
  const metrics = Object.keys(forecast.baseline_metrics);

  const getChangeIcon = (baseline: number, projected: number) => {
    const change = projected - baseline;
    if (Math.abs(change) < 0.1) return <Minus className="w-4 h-4 text-neutral-400" />;
    return change > 0 ? (
      <TrendingUp className="w-4 h-4 text-green-600" />
    ) : (
      <TrendingDown className="w-4 h-4 text-red-600" />
    );
  };

  const getChangeColor = (baseline: number, projected: number) => {
    const change = projected - baseline;
    if (Math.abs(change) < 0.1) return 'text-neutral-600';
    return change > 0 ? 'text-green-600' : 'text-red-600';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="feature-card-glass p-6 md:p-8"
    >
      <h3 className="text-h3 font-normal text-black mb-6">Metric Projections</h3>

      <div className="space-y-6">
        {metrics.map((metric, idx) => {
          const baseline = forecast.baseline_metrics[metric];
          const projected = forecast.projected_metrics[metric];
          const change = projected - baseline;
          const changePercent = baseline > 0 ? (change / baseline) * 100 : 0;

          return (
            <motion.div
              key={metric}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-white border border-neutral-200 rounded-lg p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-base font-normal text-black capitalize">
                  {metric.replace('_', ' ')}
                </h4>
                <div className="flex items-center gap-2">
                  {getChangeIcon(baseline, projected)}
                  <span className={`text-sm font-medium ${getChangeColor(baseline, projected)}`}>
                    {change > 0 ? '+' : ''}{change.toFixed(2)}
                  </span>
                  <span className={`text-xs ${getChangeColor(baseline, projected)}`}>
                    ({change > 0 ? '+' : ''}{changePercent.toFixed(1)}%)
                  </span>
                </div>
              </div>

              <div className="relative">
                <div className="flex justify-between text-xs text-neutral-500 mb-1">
                  <span>Current: {baseline.toFixed(2)}</span>
                  <span>Projected: {projected.toFixed(2)}</span>
                </div>
                <div className="w-full bg-neutral-200 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-red-400 to-green-400 h-2 rounded-full transition-all duration-1000"
                    style={{
                      width: `${Math.min(Math.max((baseline / 10) * 100, 10), 90)}%`,
                      marginLeft: '5%'
                    }}
                  />
                  <div
                    className="absolute top-0 bg-black rounded-full h-2 w-1 transition-all duration-1000"
                    style={{
                      left: `${5 + (projected / 10) * 85}%`
                    }}
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-6 pt-6 border-t border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
          <div className="bg-red-50 rounded-lg p-3 border border-red-100">
            <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Declining Areas</p>
            <p className="text-lg font-normal text-red-600">
              {metrics.filter(m => forecast.projected_metrics[m] < forecast.baseline_metrics[m]).length}
            </p>
          </div>
          <div className="bg-yellow-50 rounded-lg p-3 border border-yellow-100">
            <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Stable Areas</p>
            <p className="text-lg font-normal text-yellow-600">
              {metrics.filter(m => Math.abs(forecast.projected_metrics[m] - forecast.baseline_metrics[m]) < 0.1).length}
            </p>
          </div>
          <div className="bg-green-50 rounded-lg p-3 border border-green-100">
            <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Improving Areas</p>
            <p className="text-lg font-normal text-green-600">
              {metrics.filter(m => forecast.projected_metrics[m] > forecast.baseline_metrics[m]).length}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

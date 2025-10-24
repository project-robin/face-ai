import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Loader, Calendar, Brain, Shield } from 'lucide-react';
import { CircularProgress } from '../../infographics/CircularProgress';
import { ForecastPreview } from './ForecastPreview';
import { RiskFactorsList } from './RiskFactorsList';
import { HabitTracker } from './HabitTracker';
import { useAuth } from '../../../contexts/AuthContext';

interface Forecast {
  id: string;
  forecast_years: number;
  baseline_metrics: Record<string, number>;
  projected_metrics: Record<string, number>;
  risk_factors: string[];
  prevention_plan: string[];
  generated_image?: string;
  created_at: string;
}

interface AgingForecasterProps {
  reportId: string;
}

export function AgingForecaster({ reportId }: AgingForecasterProps) {
  const { session } = useAuth();
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [forecastYears, setForecastYears] = useState<5 | 10>(5);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchForecast();
  }, [reportId]);

  const fetchForecast = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/forecast/${reportId}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (response.ok) {
        const data = await response.json();
        setForecast(data.forecast || null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load forecast');
    } finally {
      setLoading(false);
    }
  };

  const generateForecast = async (years: 5 | 10) => {
    try {
      setGenerating(true);
      setError(null);
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/forecast/generate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            reportId,
            forecastYears: years
          })
        }
      );

      if (response.ok) {
        const data = await response.json();
        setForecast(data.forecast);
        setForecastYears(years);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate forecast');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="feature-card-glass p-6">
        <div className="flex items-center gap-3 mb-2">
          <Brain className="w-6 h-6 text-black" />
          <h2 className="text-h2 font-normal text-black">Aging & Risk Forecaster</h2>
        </div>
        <p className="text-neutral-600">AI-powered 5/10-year facial aging projections with prevention planning</p>
      </div>

      {/* Error State */}
      {error && (
        <div className="feature-card-glass p-4 flex items-start gap-3 border border-red-200 bg-red-50">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-900">Error</p>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Forecast Controls */}
      {!forecast && (
        <div className="feature-card-glass p-6">
          <h3 className="text-h3 font-normal text-black mb-4">Generate Your Forecast</h3>
          <p className="text-sm text-neutral-600 mb-6">
            Choose a time horizon to see how your facial features may change over time
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="border border-neutral-200 rounded-lg p-4 cursor-pointer hover:border-sage-400 transition-colors"
                 onClick={() => generateForecast(5)}>
              <div className="flex items-center gap-3 mb-2">
                <Calendar className="w-5 h-5 text-sage-600" />
                <span className="font-medium text-black">5 Year Forecast</span>
              </div>
              <p className="text-sm text-neutral-600">See changes in the next 5 years</p>
            </div>

            <div className="border border-neutral-200 rounded-lg p-4 cursor-pointer hover:border-sage-400 transition-colors"
                 onClick={() => generateForecast(10)}>
              <div className="flex items-center gap-3 mb-2">
                <Calendar className="w-5 h-5 text-sage-600" />
                <span className="font-medium text-black">10 Year Forecast</span>
              </div>
              <p className="text-sm text-neutral-600">Long-term aging projections</p>
            </div>
          </div>

          {generating && (
            <div className="flex items-center justify-center gap-3 py-4">
              <Loader className="w-5 h-5 animate-spin text-neutral-600" />
              <p className="text-neutral-600">Generating AI forecast...</p>
            </div>
          )}
        </div>
      )}

      {/* Forecast Display */}
      {forecast && (
        <>
          {/* Forecast Header */}
          <div className="feature-card-glass p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-h3 font-normal text-black">
                  {forecastYears} Year Aging Forecast
                </h3>
                <p className="text-sm text-neutral-600">
                  Generated on {new Date(forecast.created_at).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => generateForecast(forecastYears)}
                disabled={generating}
                className="text-sm text-sage-600 hover:text-sage-700 disabled:opacity-50"
              >
                Regenerate
              </button>
            </div>

            {/* Score Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="text-center">
                <p className="text-sm font-normal text-neutral-600 uppercase tracking-wide mb-3">Current Score</p>
                <CircularProgress
                  score={Math.min((Object.values(forecast.baseline_metrics)[0] || 0) * 10, 100)}
                  size={150}
                  label={`${(Object.values(forecast.baseline_metrics)[0] || 0).toFixed(1)}/10`}
                  color="#E11D48"
                />
              </div>

              <div className="text-center">
                <p className="text-sm font-normal text-neutral-600 uppercase tracking-wide mb-3">
                  Projected Score ({forecastYears} years)
                </p>
                <CircularProgress
                  score={Math.min((Object.values(forecast.projected_metrics)[0] || 0) * 10, 100)}
                  size={150}
                  label={`${(Object.values(forecast.projected_metrics)[0] || 0).toFixed(1)}/10`}
                  color="#059669"
                />
              </div>
            </div>
          </div>

          {/* Forecast Details */}
          <ForecastPreview forecast={forecast} />

          {/* Risk Factors */}
          <RiskFactorsList riskFactors={forecast.risk_factors} />

          {/* Prevention Plan */}
          <div className="feature-card-glass p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-sage-600" />
              <h3 className="text-h3 font-normal text-black">Prevention Plan</h3>
            </div>

            <div className="space-y-3">
              {forecast.prevention_plan.map((step, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="flex items-start gap-3 p-3 bg-sage-50 rounded-lg border border-sage-100"
                >
                  <span className="flex-shrink-0 w-6 h-6 bg-sage-600 text-white rounded-full flex items-center justify-center text-xs font-medium">
                    {idx + 1}
                  </span>
                  <span className="text-sm text-neutral-700">{step}</span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Habit Tracker */}
          <HabitTracker userId={reportId} />
        </>
      )}

      {/* Loading State */}
      {loading && (
        <div className="feature-card-glass p-8 flex items-center justify-center gap-3">
          <Loader className="w-5 h-5 animate-spin text-neutral-600" />
          <p className="text-neutral-600">Loading forecast...</p>
        </div>
      )}
    </motion.div>
  );
}

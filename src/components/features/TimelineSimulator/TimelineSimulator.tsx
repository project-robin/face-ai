import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Loader } from 'lucide-react';
import { CircularProgress } from '../../infographics/CircularProgress';
import { StagePreview } from './StagePreview';
import { HabitSlider } from './HabitSlider';
import { useAuth } from '../../../contexts/AuthContext';

interface TimelineData {
  id: string;
  stage: 'week1' | 'month1' | 'month3' | 'month6';
  projected_score: number;
  improvements_applied: string[];
  habit_correlation: Record<string, number>;
  created_at: string;
}

interface TimelineSimulatorProps {
  reportId: string;
}

const STAGE_LABELS = {
  week1: 'Week 1',
  month1: '1 Month',
  month3: '3 Months',
  month6: '6 Months'
};

export function TimelineSimulator({ reportId }: TimelineSimulatorProps) {
  const { session } = useAuth();
  const [selectedStage, setSelectedStage] = useState<'week1' | 'month1' | 'month3' | 'month6'>('week1');
  const [timeline, setTimeline] = useState<TimelineData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [habitChanges, setHabitChanges] = useState<Record<string, number>>({});

  useEffect(() => {
    fetchTimeline();
  }, [reportId]);

  const fetchTimeline = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = session?.access_token;
      
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/timeline/${reportId}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (!response.ok) {
        if (response.status === 404) {
          // Generate timeline if not exists
          await generateTimeline();
        } else {
          throw new Error('Failed to fetch timeline');
        }
      } else {
        const data = await response.json();
        setTimeline(data.timeline || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load timeline');
    } finally {
      setLoading(false);
    }
  };

  const generateTimeline = async () => {
    try {
      const token = session?.access_token;
      
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/timeline/generate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ reportId })
        }
      );

      if (response.ok) {
        const data = await response.json();
        setTimeline(data.timeline || []);
      }
    } catch (err) {
      console.error('Failed to generate timeline:', err);
    }
  };

  const currentStageData = timeline.find(t => t.stage === selectedStage);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="feature-card-glass p-6">
        <h2 className="text-h2 font-normal text-black mb-2">Transformation Timeline</h2>
        <p className="text-neutral-600">See your projected improvements over time with habit tracking</p>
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

      {/* Loading State */}
      {loading && (
        <div className="feature-card-glass p-8 flex items-center justify-center gap-3">
          <Loader className="w-5 h-5 animate-spin text-neutral-600" />
          <p className="text-neutral-600">Generating timeline...</p>
        </div>
      )}

      {/* Stage Selector */}
      {!loading && (
        <>
          <div className="feature-card-glass p-6">
            <p className="text-sm font-normal text-neutral-600 mb-4 uppercase tracking-wide">Select Timeline Stage</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {(Object.entries(STAGE_LABELS) as [keyof typeof STAGE_LABELS, string][]).map(([stage, label]) => (
                <motion.button
                  key={stage}
                  onClick={() => setSelectedStage(stage)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`py-3 px-4 rounded-lg font-normal text-sm transition-all ${
                    selectedStage === stage
                      ? 'bg-black text-white shadow-lg'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {label}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Stage Preview */}
          {currentStageData && (
            <StagePreview stage={currentStageData} />
          )}

          {/* Habit Simulator */}
          <HabitSlider reportId={reportId} onHabitChange={setHabitChanges} />
        </>
      )}
    </motion.div>
  );
}

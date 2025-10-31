import { Flame, Target, CalendarClock, CheckCircle2, Circle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { AdaptivePlaybook } from '../types/playbook';
import { playbookService } from '../services/playbookService';
import { CalendarExportModal } from './CalendarExportModal';

interface AdaptivePlaybookPanelProps {
  playbook: AdaptivePlaybook;
  reportId?: string;
}

const effortColorMap: Record<'low' | 'medium' | 'high', string> = {
  low: 'bg-emerald-100 text-emerald-800',
  medium: 'bg-amber-100 text-amber-800',
  high: 'bg-rose-100 text-rose-800',
};

const cadenceLabel: Record<'daily' | 'weekly' | 'monthly', string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

const formatMetricValue = (value: number, unit: AdaptivePlaybook['metrics'][number]['unit']) => {
  if (unit === 'percentile' || unit === 'streaks') {
    return Math.round(value).toString();
  }
  return value.toFixed(1);
};

export function AdaptivePlaybookPanel({ playbook, reportId }: AdaptivePlaybookPanelProps) {
  const calendarInPilot = true;

  const [progressMap, setProgressMap] = useState<Record<string, boolean>>({});
  const [streakStats, setStreakStats] = useState({ bestStreak: 0, currentStreak: 0, totalCompleted: 0 });
  const [showCalendarModal, setShowCalendarModal] = useState(false);

  useEffect(() => {
    if (reportId) {
      loadProgress();
    }
  }, [reportId]);

  const loadProgress = async () => {
    if (!reportId) return;
    
    try {
      const { progress, stats } = await playbookService.getProgress(reportId);
      
      const map: Record<string, boolean> = {};
      progress.forEach(p => {
        map[p.step_id] = p.completed;
      });
      
      setProgressMap(map);
      setStreakStats({
        bestStreak: stats.bestStreak,
        currentStreak: 0,  // Reset current streak on load (will update after completion)
        totalCompleted: stats.totalCompleted
      });
    } catch (error) {
      console.error('[PLAYBOOK-PANEL] Failed to load progress:', error);
    }
  };

  const handleLogCompletion = async (stepId: string, phaseId: string) => {
    if (!reportId) {
      alert('Unable to track progress. Please save your analysis first.');
      return;
    }

    try {
      const result = await playbookService.logStepCompletion(reportId, stepId, phaseId);
      
      if (result.success) {
        setProgressMap(prev => ({ ...prev, [stepId]: true }));
        setStreakStats(prev => ({
          ...prev,
          bestStreak: result.progress.bestStreak,
          currentStreak: result.progress.currentStreak,
          totalCompleted: prev.totalCompleted + 1
        }));
      }
    } catch (error) {
      console.error('[PLAYBOOK-PANEL] Failed to log completion:', error);
      alert('Failed to log completion. Please try again.');
    }
  };

  const isStepCompleted = (stepId: string) => {
    return progressMap[stepId] === true;
  };

  return (
    <div className="space-y-8">
      <motion.div className="glass-card p-6 md:p-8" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex flex-col gap-3 md:gap-4">
          <span className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-500">
            <Flame size={14} /> Adaptive Playbook
          </span>
          <h2 className="text-h2 font-normal text-black">Focus on {playbook.focusArea}</h2>
          <p className="text-sm text-neutral-600 max-w-2xl">
            Tailored to your latest analysis. Follow the phases, keep streaks alive, and watch your percentile climb.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
            {playbook.metrics.map((metric, index) => (
              <div key={metric.label} className="glass-card-sage p-4">
                {index === 2 && (
                  <div className="text-xs text-sage-700 mb-1">
                    {streakStats.bestStreak > 0 ? (
                      <>
                        <p>🔥 Best: {streakStats.bestStreak} days</p>
                        {streakStats.currentStreak > 0 && (
                          <p>⚡ Today: {streakStats.currentStreak}</p>
                        )}
                      </>
                    ) : (
                      <p>🎯 Start your streak!</p>
                    )}
                  </div>
                )}
                <p className="text-xs uppercase tracking-wide text-neutral-500 mb-2">{metric.label}</p>
                <p className="text-2xl font-normal text-black">
                  {formatMetricValue(metric.current, metric.unit)} → {formatMetricValue(metric.target, metric.unit)}
                  {metric.unit === 'points' ? '/10' : metric.unit === 'percentile' ? ' pct' : metric.unit === 'streaks' ? ' days' : ''}
                </p>
                {metric.unit === 'percentile' && (
                  <p className="text-xs text-neutral-500 mt-1">Target top {Math.max(1, 100 - Math.round(metric.target))}%</p>
                )}
                {metric.unit === 'streaks' && (
                  <p className="text-xs text-neutral-500 mt-1">Aim for {Math.round(metric.target)} day streak per phase</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {playbook.phases.map((phase, index) => (
          <motion.div
            key={phase.id}
            className="feature-card-glass h-full flex flex-col"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1, duration: 0.4 }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-neutral-400 mb-2">{phase.timeframe}</p>
                <h3 className="text-h3 font-normal text-black mb-2">{phase.title}</h3>
              </div>
              <div className="text-right">
                <p className="text-xs text-neutral-500">Target</p>
                <p className="text-lg font-semibold text-black">{phase.expectedGain.toFixed(1)}/10</p>
              </div>
            </div>
            <p className="text-sm text-neutral-600 mb-4">{phase.focus}</p>
            <div className="space-y-4 flex-1">
              {phase.steps.map(step => (
                <div key={step.id} className="bg-white border border-neutral-200 rounded-md p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-black">{step.title}</h4>
                      <p className="text-xs text-neutral-600 mt-1 leading-relaxed">{step.description}</p>
                    </div>
                    <span className={`text-[10px] px-2 py-1 rounded-full uppercase tracking-wide ${effortColorMap[step.effort]}`}>
                      {step.effort} effort
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
                      <CalendarClock size={12} /> {cadenceLabel[step.cadence]}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
                      <Target size={12} /> +{step.impact.toFixed(1)} pts
                    </span>
                    {step.tags.map(tag => (
                      <span key={tag} className="text-[10px] uppercase tracking-wide bg-neutral-100 text-neutral-600 px-2 py-1 rounded-sm">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between mt-4">
                    {isStepCompleted(step.id) ? (
                      <div className="text-xs font-medium text-emerald-700 inline-flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600" /> Completed
                      </div>
                    ) : (
                      <button 
                        onClick={() => handleLogCompletion(step.id, phase.id)}
                        className="text-xs font-medium text-black hover:text-sage-700 inline-flex items-center gap-2 transition-colors"
                      >
                        <Circle size={14} /> Mark complete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div className="glass-card p-6 md:p-8" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <h3 className="text-h3 font-normal text-black mb-2">Check-in Rituals</h3>
            <p className="text-sm text-neutral-600 max-w-xl">
              Consistency compounds results. Use these prompts to stay accountable and capture content for social sharing or your coach.
            </p>
          </div>
          <div className="flex flex-col md:items-end gap-2">
            <button 
              onClick={calendarInPilot ? undefined : () => setShowCalendarModal(true)}
              disabled
              title="Calendar sync is in friendly testing"
              className="btn-muse px-4 py-2 text-sm opacity-60 cursor-not-allowed"
            >
              Calendar sync in pilot
            </button>
            <p className="text-xs text-neutral-600 max-w-xs md:text-right">
              We’re finishing touches on automated reminders. You’ll be able to sync sessions straight to Google Calendar very soon.
            </p>
            {streakStats.totalCompleted > 0 && (
              <div className="px-4 py-2 text-sm bg-emerald-50 text-emerald-800 rounded-sm">
                ✓ {streakStats.totalCompleted} completed
              </div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          {playbook.recommendedCheckIns.map(checkIn => (
            <div key={checkIn.label} className="border border-neutral-200 rounded-md p-4">
              <div className="flex items-center gap-2 mb-3 text-xs uppercase tracking-widest text-neutral-500">
                <CheckCircle2 size={14} /> {checkIn.cadence}
              </div>
              <p className="text-sm text-black font-medium">{checkIn.label}</p>
              <p className="text-xs text-neutral-500 mt-2">Tap to attach photo or journal note (coming soon)</p>
            </div>
          ))}
        </div>
      </motion.div>

      {reportId && !calendarInPilot && (
        <CalendarExportModal
          isOpen={showCalendarModal}
          onClose={() => setShowCalendarModal(false)}
          reportId={reportId}
          playbook={playbook}
        />
      )}
    </div>
  );
}

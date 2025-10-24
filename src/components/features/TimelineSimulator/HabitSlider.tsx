import { useState } from 'react';
import { motion } from 'framer-motion';
import { Loader } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';

interface HabitSliderProps {
  reportId: string;
  onHabitChange: (habits: Record<string, number>) => void;
}

const HABITS = [
  { id: 'skincare', label: 'Skincare Routine', icon: '✨' },
  { id: 'sleep', label: 'Sleep Quality', icon: '😴' },
  { id: 'exercise', label: 'Exercise', icon: '💪' },
  { id: 'diet', label: 'Diet Quality', icon: '🥗' },
  { id: 'sunscreen', label: 'Sun Protection', icon: '☀️' }
];

export function HabitSlider({ reportId, onHabitChange }: HabitSliderProps) {
  const { session } = useAuth();
  const [habits, setHabits] = useState<Record<string, number>>({
    skincare: 0.5,
    sleep: 0.5,
    exercise: 0.5,
    diet: 0.5,
    sunscreen: 0.5
  });
  const [simulating, setSimulating] = useState(false);
  const [simulation, setSimulation] = useState<any>(null);

  const handleHabitChange = (habitId: string, value: number) => {
    const updated = { ...habits, [habitId]: value };
    setHabits(updated);
    onHabitChange(updated);
  };

  const simulateHabits = async () => {
    try {
      setSimulating(true);
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/timeline/simulate-habit`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            reportId,
            habitChanges: habits
          })
        }
      );

      if (response.ok) {
        const data = await response.json();
        setSimulation(data.simulation);
      }
    } catch (err) {
      console.error('Simulation failed:', err);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="feature-card-glass p-6 md:p-8"
    >
      <h3 className="text-h3 font-normal text-black mb-6">What-If Habit Simulator</h3>
      <p className="text-sm text-neutral-600 mb-6">Adjust your habits to see projected impact on your transformation</p>

      <div className="space-y-6">
        {HABITS.map((habit, idx) => (
          <motion.div
            key={habit.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <div className="flex items-center justify-between mb-2">
              <label className="flex items-center gap-2 text-sm font-normal text-neutral-700">
                <span className="text-lg">{habit.icon}</span>
                {habit.label}
              </label>
              <span className="text-sm font-medium text-sage-600">
                {Math.round(habits[habit.id] * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={habits[habit.id]}
              onChange={(e) => handleHabitChange(habit.id, parseFloat(e.target.value))}
              className="w-full h-2 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-sage-600"
            />
          </motion.div>
        ))}
      </div>

      <motion.button
        onClick={simulateHabits}
        disabled={simulating}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full mt-8 btn-glass py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {simulating ? (
          <>
            <Loader className="w-4 h-4 animate-spin" />
            Simulating...
          </>
        ) : (
          'Calculate Impact'
        )}
      </motion.button>

      {/* Simulation Results */}
      {simulation && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mt-8 pt-8 border-t border-gray-200"
        >
          <h4 className="text-base font-normal text-black mb-4">Projected Impact</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-sage-50 rounded-lg p-4 border border-sage-100">
              <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Score Delta</p>
              <p className="text-2xl font-normal text-sage-600">
                +{simulation.score_delta?.toFixed(1) || '0'}
              </p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
              <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Timeline Acceleration</p>
              <p className="text-2xl font-normal text-blue-600">
                {simulation.timeline_acceleration?.toFixed(1) || '0'}x
              </p>
            </div>
            <div className="bg-purple-50 rounded-lg p-4 border border-purple-100">
              <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Affected Metrics</p>
              <p className="text-2xl font-normal text-purple-600">
                {simulation.affected_metrics?.length || 0}
              </p>
            </div>
          </div>

          {simulation.affected_metrics && (
            <div className="mt-4">
              <p className="text-sm font-normal text-neutral-600 mb-2">Metrics Improved:</p>
              <div className="flex flex-wrap gap-2">
                {simulation.affected_metrics.map((metric: string, idx: number) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-sage-100 text-sage-700 rounded-full text-xs font-medium"
                  >
                    {metric}
                  </span>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}

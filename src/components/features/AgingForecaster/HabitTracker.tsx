import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Check, Calendar, Target } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';

interface Habit {
  id: string;
  habit_type: 'sunscreen' | 'sleep' | 'exercise' | 'diet' | 'skincare';
  frequency: 'daily' | 'weekly' | 'monthly';
  impact_score: number;
  tracked_since: string;
  last_logged: string;
  streak_days: number;
}

interface HabitTrackerProps {
  userId: string;
}

const HABIT_CONFIGS = {
  sunscreen: { label: 'Sunscreen', icon: '☀️', color: 'text-orange-600' },
  sleep: { label: 'Sleep Quality', icon: '😴', color: 'text-blue-600' },
  exercise: { label: 'Exercise', icon: '💪', color: 'text-green-600' },
  diet: { label: 'Healthy Diet', icon: '🥗', color: 'text-purple-600' },
  skincare: { label: 'Skincare Routine', icon: '✨', color: 'text-pink-600' }
};

export function HabitTracker({ userId }: HabitTrackerProps) {
  const { session } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [newHabit, setNewHabit] = useState({
    habit_type: 'sunscreen' as keyof typeof HABIT_CONFIGS,
    frequency: 'daily' as 'daily' | 'weekly' | 'monthly'
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchHabits();
  }, [userId]);

  const fetchHabits = async () => {
    try {
      setLoading(true);
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/habits/${userId}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (response.ok) {
        const data = await response.json();
        setHabits(data.habits || []);
      }
    } catch (err) {
      console.error('Failed to fetch habits:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateHabit = async () => {
    try {
      setCreating(true);
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/habits/track`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            habitType: newHabit.habit_type,
            frequency: newHabit.frequency
          })
        }
      );

      if (response.ok) {
        setNewHabit({
          habit_type: 'sunscreen',
          frequency: 'daily'
        });
        fetchHabits();
      }
    } catch (err) {
      console.error('Failed to create habit:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleLogHabit = async (habitId: string) => {
    try {
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/habits/track`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ habitId })
        }
      );

      if (response.ok) {
        fetchHabits();
      }
    } catch (err) {
      console.error('Failed to log habit:', err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="feature-card-glass p-6"
    >
      <div className="flex items-center gap-2 mb-6">
        <Target className="w-5 h-5 text-sage-600" />
        <h3 className="text-h3 font-normal text-black">Habit Tracking</h3>
      </div>

      {/* Create New Habit */}
      <div className="bg-sage-50 rounded-lg p-4 border border-sage-100 mb-6">
        <p className="text-sm font-normal text-neutral-700 mb-3">Start Tracking a New Habit</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          <select
            value={newHabit.habit_type}
            onChange={(e) => setNewHabit({ ...newHabit, habit_type: e.target.value as keyof typeof HABIT_CONFIGS })}
            className="p-2 border border-neutral-200 rounded text-sm focus:outline-none focus:border-sage-400"
          >
            {Object.entries(HABIT_CONFIGS).map(([type, config]) => (
              <option key={type} value={type}>
                {config.icon} {config.label}
              </option>
            ))}
          </select>

          <select
            value={newHabit.frequency}
            onChange={(e) => setNewHabit({ ...newHabit, frequency: e.target.value as 'daily' | 'weekly' | 'monthly' })}
            className="p-2 border border-neutral-200 rounded text-sm focus:outline-none focus:border-sage-400"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>

        <button
          onClick={handleCreateHabit}
          disabled={creating}
          className="btn-glass py-2 px-4 text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {creating ? (
            <>
              <div className="w-4 h-4 border-2 border-sage-600 border-t-transparent rounded-full animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Start Tracking
            </>
          )}
        </button>
      </div>

      {/* Habits List */}
      <div>
        <p className="text-sm font-normal text-neutral-700 mb-4">Your Active Habits</p>

        {loading ? (
          <p className="text-sm text-neutral-500">Loading habits...</p>
        ) : habits.length > 0 ? (
          <div className="space-y-3">
            {habits.map((habit, idx) => {
              const config = HABIT_CONFIGS[habit.habit_type];
              const today = new Date().toDateString();
              const lastLogged = new Date(habit.last_logged).toDateString();
              const isTodayLogged = today === lastLogged;

              return (
                <motion.div
                  key={habit.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bg-white border border-neutral-200 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{config.icon}</span>
                      <div>
                        <p className="text-sm font-medium text-black">{config.label}</p>
                        <div className="flex items-center gap-2 text-xs text-neutral-500">
                          <Calendar className="w-3 h-3" />
                          <span>{habit.frequency}</span>
                          <span>•</span>
                          <span>{habit.streak_days} day streak</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Impact</p>
                      <p className={`text-sm font-medium ${config.color}`}>
                        +{(habit.impact_score * 100).toFixed(0)}%
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleLogHabit(habit.id)}
                    disabled={isTodayLogged}
                    className={`w-full py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                      isTodayLogged
                        ? 'bg-green-100 text-green-700 cursor-default'
                        : 'bg-sage-600 text-white hover:bg-sage-700'
                    }`}
                  >
                    {isTodayLogged ? (
                      <>
                        <Check className="w-4 h-4" />
                        Completed Today
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        Mark Complete
                      </>
                    )}
                  </button>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <Target className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
            <p className="text-neutral-600">No habits tracked yet</p>
            <p className="text-sm text-neutral-500 mt-1">Start building healthy routines!</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

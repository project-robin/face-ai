import { motion } from 'framer-motion';
import { Flame, TrendingUp, CheckCircle2, Calendar } from 'lucide-react';

interface StreakWidgetProps {
  currentStreak: number;
  bestStreak: number;
  totalCheckIns: number;
  lastCheckIn: string | null;
}

export function StreakWidget({ currentStreak, bestStreak, totalCheckIns, lastCheckIn }: StreakWidgetProps) {
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStreakMessage = () => {
    if (currentStreak === 0) return 'Start your journey!';
    if (currentStreak === 1) return 'Great start!';
    if (currentStreak < 4) return 'Keep it up!';
    if (currentStreak < 8) return 'You\'re on fire! 🔥';
    if (currentStreak < 12) return 'Unstoppable!';
    return 'Legend! 🏆';
  };

  const getStreakColor = () => {
    if (currentStreak === 0) return 'from-neutral-50 to-neutral-100';
    if (currentStreak < 4) return 'from-orange-50 to-red-50';
    if (currentStreak < 8) return 'from-red-50 to-orange-50';
    return 'from-orange-100 to-red-100';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className={`glass-card p-6 md:p-8 bg-gradient-to-br ${getStreakColor()}`}
    >
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl md:text-2xl font-normal text-black mb-1 tracking-tight">
            Weekly Check-In Streak
          </h2>
          <p className="text-sm text-neutral-600">
            {getStreakMessage()}
          </p>
        </div>
        <div className={`w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center ${
          currentStreak > 0 ? 'bg-orange-500 animate-pulse' : 'bg-neutral-300'
        }`}>
          <Flame className={`w-6 h-6 md:w-7 md:h-7 ${
            currentStreak > 0 ? 'text-white' : 'text-neutral-500'
          }`} />
        </div>
      </div>

      {/* Main Streak Display */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 mb-2">
            <Flame className="w-5 h-5 text-orange-500" />
            <span className="text-3xl md:text-4xl font-normal text-black">
              {currentStreak}
            </span>
          </div>
          <p className="text-xs text-neutral-600 uppercase tracking-wider">
            Current
          </p>
        </div>

        <div className="text-center border-x border-neutral-300">
          <div className="flex items-center justify-center gap-1 mb-2">
            <TrendingUp className="w-5 h-5 text-blue-500" />
            <span className="text-3xl md:text-4xl font-normal text-black">
              {bestStreak}
            </span>
          </div>
          <p className="text-xs text-neutral-600 uppercase tracking-wider">
            Best
          </p>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-1 mb-2">
            <CheckCircle2 className="w-5 h-5 text-green-500" />
            <span className="text-3xl md:text-4xl font-normal text-black">
              {totalCheckIns}
            </span>
          </div>
          <p className="text-xs text-neutral-600 uppercase tracking-wider">
            Total
          </p>
        </div>
      </div>

      {/* Last Check-In */}
      {lastCheckIn && (
        <div className="flex items-center justify-center gap-2 pt-4 border-t border-neutral-300">
          <Calendar className="w-4 h-4 text-neutral-500" />
          <span className="text-sm text-neutral-600">
            Last check-in: <strong className="text-black font-medium">{formatDate(lastCheckIn)}</strong>
          </span>
        </div>
      )}

      {/* Progress Bar */}
      {currentStreak > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-neutral-600">Progress to 12 weeks</span>
            <span className="text-xs font-medium text-black">
              {Math.min(Math.round((currentStreak / 12) * 100), 100)}%
            </span>
          </div>
          <div className="w-full bg-neutral-200 rounded-full h-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min((currentStreak / 12) * 100, 100)}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full"
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}

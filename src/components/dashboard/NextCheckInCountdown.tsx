import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Calendar, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface NextCheckInCountdownProps {
  reportId: string | null;
}

export function NextCheckInCountdown({ reportId }: NextCheckInCountdownProps) {
  const navigate = useNavigate();
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isToday: false
  });

  const getNextSunday = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysUntilSunday = dayOfWeek === 0 ? 7 : 7 - dayOfWeek;
    
    const nextSunday = new Date(now);
    nextSunday.setDate(now.getDate() + daysUntilSunday);
    nextSunday.setHours(11, 0, 0, 0);
    
    return nextSunday;
  };

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const nextSunday = getNextSunday();
      const difference = nextSunday.getTime() - now.getTime();

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((difference / 1000 / 60) % 60);
        const seconds = Math.floor((difference / 1000) % 60);

        setTimeLeft({
          days,
          hours,
          minutes,
          seconds,
          isToday: days === 0 && hours <= 12
        });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleCheckInNow = () => {
    if (reportId) {
      navigate(`/check-in/${reportId}`);
    }
  };

  const isCheckInTime = timeLeft.isToday && timeLeft.hours <= 2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className={`glass-card p-6 md:p-8 ${
        isCheckInTime 
          ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-300'
          : 'bg-gradient-to-br from-blue-50 to-indigo-50'
      }`}
    >
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl md:text-2xl font-normal text-black mb-1 tracking-tight">
            Next Check-In
          </h2>
          <p className="text-sm text-neutral-600">
            {isCheckInTime ? "It's time! 🎉" : "Sunday 11:00 AM"}
          </p>
        </div>
        <div className="w-12 h-12 md:w-14 md:h-14 bg-blue-100 rounded-full flex items-center justify-center">
          <Calendar className="w-6 h-6 md:w-7 md:h-7 text-blue-600" />
        </div>
      </div>

      {/* Countdown Display */}
      <div className="grid grid-cols-4 gap-2 md:gap-4 mb-6">
        <div className="text-center">
          <div className="bg-white/50 rounded-lg p-3 md:p-4 mb-2">
            <span className="text-2xl md:text-3xl font-normal text-black">
              {timeLeft.days}
            </span>
          </div>
          <p className="text-xs text-neutral-600 uppercase tracking-wider">
            Days
          </p>
        </div>

        <div className="text-center">
          <div className="bg-white/50 rounded-lg p-3 md:p-4 mb-2">
            <span className="text-2xl md:text-3xl font-normal text-black">
              {timeLeft.hours}
            </span>
          </div>
          <p className="text-xs text-neutral-600 uppercase tracking-wider">
            Hours
          </p>
        </div>

        <div className="text-center">
          <div className="bg-white/50 rounded-lg p-3 md:p-4 mb-2">
            <span className="text-2xl md:text-3xl font-normal text-black">
              {timeLeft.minutes}
            </span>
          </div>
          <p className="text-xs text-neutral-600 uppercase tracking-wider">
            Mins
          </p>
        </div>

        <div className="text-center">
          <div className="bg-white/50 rounded-lg p-3 md:p-4 mb-2">
            <span className="text-2xl md:text-3xl font-normal text-black">
              {timeLeft.seconds}
            </span>
          </div>
          <p className="text-xs text-neutral-600 uppercase tracking-wider">
            Secs
          </p>
        </div>
      </div>

      {/* Action Button */}
      {reportId && (
        <button
          onClick={handleCheckInNow}
          className={`w-full py-3 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
            isCheckInTime
              ? 'bg-green-600 text-white hover:bg-green-700 animate-pulse'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          <Clock className="w-5 h-5" />
          {isCheckInTime ? 'Check In Now!' : 'Go to Check-In Page'}
          <ArrowRight className="w-5 h-5" />
        </button>
      )}

      {/* Helper Text */}
      <p className="text-xs text-center text-neutral-500 mt-4">
        {isCheckInTime 
          ? '💪 Your weekly check-in is ready!' 
          : '📅 We\'ll remind you in your calendar'}
      </p>
    </motion.div>
  );
}

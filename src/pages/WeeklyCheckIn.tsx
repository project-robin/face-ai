import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { 
  Calendar, 
  Camera, 
  CheckCircle2, 
  Flame, 
  TrendingUp,
  ArrowRight,
  Upload,
  Smile,
  Meh,
  Frown
} from 'lucide-react';
import { API_URL } from '../config/api';
import { supabase } from '../services/supabaseClient';

interface StreakData {
  current: number;
  best: number;
  total: number;
}

export function WeeklyCheckIn() {
  const { reportId } = useParams<{ reportId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [report, setReport] = useState<any>(null);
  const [streak, setStreak] = useState<StreakData | null>(null);
  
  // Form state
  const [completionStatus, setCompletionStatus] = useState<'yes' | 'mostly' | 'partially' | 'no'>('yes');
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [moodRating, setMoodRating] = useState<number>(5);
  
  const weekNumber = parseInt(searchParams.get('week') || '0') || null;
  const engagementSource = searchParams.get('source') || 'calendar_link';

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (reportId) {
      loadCheckInData();
      trackView();
    }
  }, [reportId, user]);

  const trackView = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      await fetch(`${API_URL}/api/check-in/track-view`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          reportId,
          weekNumber,
          engagementSource
        })
      });
    } catch (error) {
      console.error('[CHECKIN] Failed to track view:', error);
    }
  };

  const loadCheckInData = useCallback(async () => {
    try {
      setLoading(true);

      // Get report data
      const { data: reportData, error: reportError } = await supabase
        .from('analysis_reports')
        .select('*')
        .eq('id', reportId)
        .eq('user_id', user?.id)
        .single();

      if (reportError || !reportData) {
        console.error('[CHECKIN] Failed to load report:', reportError);
        setLoading(false);
        return;
      }

      setReport(reportData);

      // Get streak data
      const { data: streakData, error: streakError } = await supabase.rpc('calculate_weekly_streak', {
        p_user_id: user?.id,
        p_report_id: reportId
      });

      if (!streakError && streakData?.[0]) {
        setStreak({
          current: streakData[0].current_streak,
          best: streakData[0].best_streak,
          total: streakData[0].total_check_ins
        });
      }

    } catch (error) {
      console.error('[CHECKIN] Load error:', error);
    } finally {
      setLoading(false);
    }
  }, [reportId, user]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!reportId || !user) return;

    setSubmitting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Convert photo to base64 if provided
      let photoBase64: string | undefined;
      if (photoFile) {
        const reader = new FileReader();
        photoBase64 = await new Promise((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(photoFile);
        });
      }

      const response = await fetch(`${API_URL}/api/check-in/submit-weekly`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          reportId,
          weekNumber,
          completionStatus,
          notes: notes.trim() || null,
          photoBase64,
          moodRating,
          engagementSource
        })
      });

      if (!response.ok) {
        throw new Error('Failed to submit check-in');
      }

      const result = await response.json();
      
      setStreak(result.streak);
      setSubmitted(true);

    } catch (error) {
      console.error('[CHECKIN] Submit error:', error);
      alert('Failed to submit check-in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-black mb-4">Report Not Found</h2>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full glass-card p-8 text-center"
        >
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          
          <h2 className="text-3xl font-bold text-black mb-4">Check-In Complete!</h2>
          
          {streak && streak.current > 0 && (
            <div className="bg-gradient-to-r from-orange-50 to-red-50 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Flame className="w-8 h-8 text-orange-500" />
                <span className="text-4xl font-bold text-black">{streak.current}</span>
              </div>
              <p className="text-sm text-neutral-600">
                Week Streak! Keep going strong 💪
              </p>
              {streak.current === streak.best && streak.current > 1 && (
                <p className="text-xs text-orange-600 mt-2 font-medium">
                  🎉 New personal best!
                </p>
              )}
            </div>
          )}

          <p className="text-neutral-600 mb-8">
            Your progress has been logged. See you next Sunday!
          </p>

          <div className="flex flex-col gap-3">
            <button
              onClick={() => navigate(`/report/${reportId}`)}
              className="px-6 py-3 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2"
            >
              View Full Playbook
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="px-6 py-3 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-black mb-2">
            Weekly Progress Check-In
          </h1>
          <p className="text-neutral-600">
            {weekNumber ? `Week ${weekNumber} of 12` : 'Track your transformation journey'}
          </p>
        </motion.div>

        {/* Streak Display */}
        {streak && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6 mb-6"
          >
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Flame className="w-5 h-5 text-orange-500" />
                  <span className="text-2xl font-bold text-black">{streak.current}</span>
                </div>
                <p className="text-xs text-neutral-600">Current Streak</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <TrendingUp className="w-5 h-5 text-blue-500" />
                  <span className="text-2xl font-bold text-black">{streak.best}</span>
                </div>
                <p className="text-xs text-neutral-600">Best Streak</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span className="text-2xl font-bold text-black">{streak.total}</span>
                </div>
                <p className="text-xs text-neutral-600">Total Check-Ins</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Main Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-8"
        >
          <h2 className="text-xl font-semibold text-black mb-6">
            How did this week go?
          </h2>

          {/* Completion Status */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-black mb-3">
              Did you complete your weekly goals?
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'yes', label: '✓ Yes, all done!', color: 'green' },
                { value: 'mostly', label: '👍 Mostly done', color: 'blue' },
                { value: 'partially', label: '🤏 Partially', color: 'yellow' },
                { value: 'no', label: '✗ Not really', color: 'red' }
              ].map(option => (
                <button
                  key={option.value}
                  onClick={() => setCompletionStatus(option.value as any)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    completionStatus === option.value
                      ? 'border-black bg-neutral-100'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <span className="text-sm font-medium">{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Mood Rating */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-black mb-3">
              How are you feeling?
            </label>
            <div className="flex gap-3 justify-center">
              {[
                { value: 5, icon: Smile, label: 'Great' },
                { value: 4, icon: Smile, label: 'Good' },
                { value: 3, icon: Meh, label: 'Okay' },
                { value: 2, icon: Frown, label: 'Not great' },
                { value: 1, icon: Frown, label: 'Struggling' }
              ].map(({ value, icon: Icon, label }) => (
                <button
                  key={value}
                  onClick={() => setMoodRating(value)}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    moodRating === value
                      ? 'border-black bg-neutral-100'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                  title={label}
                >
                  <Icon className="w-6 h-6" />
                </button>
              ))}
            </div>
          </div>

          {/* Photo Upload */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-black mb-3">
              Progress Photo (Optional)
            </label>
            <div className="border-2 border-dashed border-neutral-300 rounded-lg p-6 text-center hover:border-neutral-400 transition-colors">
              {photoPreview ? (
                <div className="relative">
                  <img
                    src={photoPreview}
                    alt="Progress photo preview"
                    className="max-h-64 mx-auto rounded-lg"
                  />
                  <button
                    onClick={() => {
                      setPhotoFile(null);
                      setPhotoPreview(null);
                    }}
                    className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer block">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  <Camera className="w-12 h-12 text-neutral-400 mx-auto mb-2" />
                  <p className="text-sm text-neutral-600 mb-1">
                    Click to upload a progress photo
                  </p>
                  <p className="text-xs text-neutral-500">
                    Compare your transformation over time
                  </p>
                </label>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-black mb-3">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What worked well? What challenges did you face? Any insights?"
              rows={4}
              className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full py-4 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors disabled:bg-neutral-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-lg font-medium"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Submitting...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-6 h-6" />
                Complete Check-In
              </>
            )}
          </button>
        </motion.div>

        {/* Tips */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200"
        >
          <p className="text-sm text-blue-900">
            <strong>💡 Pro tip:</strong> Consistency beats perfection! Even if you didn't complete everything, logging your progress helps build the habit.
          </p>
        </motion.div>
      </div>
    </div>
  );
}

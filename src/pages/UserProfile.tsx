import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { reportsService, supabase } from '../services/supabaseClient';
import { User, LogOut, FileText, Calendar, TrendingUp, Eye, Users, Droplet, Heart, Target, Edit3, Flame, Clock, History, Camera } from 'lucide-react';
import { StreakWidget } from '../components/dashboard/StreakWidget';
import { NextCheckInCountdown } from '../components/dashboard/NextCheckInCountdown';
import { CheckInHistory } from '../components/dashboard/CheckInHistory';
import { ProgressPhotoGallery } from '../components/dashboard/ProgressPhotoGallery';
import { CollapsibleWidgetSection } from '../components/dashboard/CollapsibleWidgetSection';

interface Report {
  id: string;
  created_at: string;
  overall_score: number;
  percentile?: number;
  attractiveness_score?: number;
  facial_harmony?: number;
  skin_quality?: number;
}

interface CheckInData {
  id: string;
  check_in_date: string;
  completed_form: boolean;
  mood_rating: number | null;
  notes: string | null;
  photo_url: string | null;
  week_number: number | null;
}

interface StreakData {
  currentStreak: number;
  bestStreak: number;
  totalCheckIns: number;
  lastCheckIn: string | null;
}

export function UserProfile() {
  const { user, profile, signOut, loading: authLoading } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkIns, setCheckIns] = useState<CheckInData[]>([]);
  const [streakData, setStreakData] = useState<StreakData>({
    currentStreak: 0,
    bestStreak: 0,
    totalCheckIns: 0,
    lastCheckIn: null
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }

    if (user) {
      loadReports();
    }
  }, [user, authLoading, navigate]);

  const loadReports = async () => {
    if (!user) return;
    
    setLoading(true);
    const { data, error } = await reportsService.getUserReports(user.id);
    if (!error && data) {
      setReports(data);
    }
    
    // Also load check-in data
    await loadCheckInData();
    
    setLoading(false);
  };

  const loadCheckInData = async () => {
    if (!user) return;

    try {
      // Get check-in history
      const { data: checkInsData, error: checkInsError } = await supabase
        .from('check_in_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('check_in_type', 'weekly')
        .order('check_in_date', { ascending: false })
        .limit(20);

      if (!checkInsError && checkInsData) {
        setCheckIns(checkInsData);
      }

      // Get streak data from user profile
      const { data: profileData, error: profileError } = await supabase
        .from('user_profiles')
        .select('weekly_check_in_streak, best_weekly_streak, total_weekly_check_ins, last_weekly_check_in')
        .eq('id', user.id)
        .single();

      if (!profileError && profileData) {
        setStreakData({
          currentStreak: profileData.weekly_check_in_streak || 0,
          bestStreak: profileData.best_weekly_streak || 0,
          totalCheckIns: profileData.total_weekly_check_ins || 0,
          lastCheckIn: profileData.last_weekly_check_in
        });
      }
    } catch (error) {
      console.error('[PROFILE] Error loading check-in data:', error);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const handleViewReport = (reportId: string) => {
    navigate(`/report/${reportId}`);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatGender = (gender: string | null | undefined) => {
    if (!gender) return 'Not specified';
    const genderMap: { [key: string]: string } = {
      'male': 'Male',
      'female': 'Female',
      'non-binary': 'Non-binary',
      'prefer-not-to-say': 'Prefer not to say'
    };
    return genderMap[gender] || gender;
  };

  const formatEthnicity = (ethnicity: string | null | undefined) => {
    if (!ethnicity) return 'Not specified';
    const ethnicityMap: { [key: string]: string } = {
      'caucasian': 'Caucasian/European',
      'african': 'African/African American',
      'east-asian': 'East Asian',
      'south-asian': 'South Asian',
      'hispanic': 'Hispanic/Latino',
      'middle-eastern': 'Middle Eastern',
      'mixed': 'Mixed/Multiracial',
      'other': 'Other',
      'prefer-not-to-say': 'Prefer not to say'
    };
    return ethnicityMap[ethnicity] || ethnicity;
  };

  const formatSkinType = (skinType: string | null | undefined) => {
    if (!skinType) return 'Not specified';
    return skinType.charAt(0).toUpperCase() + skinType.slice(1);
  };

  const formatLifestyle = (lifestyle: string | null | undefined) => {
    if (!lifestyle) return 'Not specified';
    const lifestyleMap: { [key: string]: string } = {
      'active': 'Active (regular exercise)',
      'moderate': 'Moderate activity',
      'sedentary': 'Sedentary',
      'athlete': 'Athlete/High performance'
    };
    return lifestyleMap[lifestyle] || lifestyle;
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-neutral-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-liquid">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12 relative z-10">
        {/* Profile Header - Glass */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-5 md:p-8 mb-6 md:mb-8"
        >
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 md:gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 md:gap-6">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-sage-50 rounded-full flex items-center justify-center flex-shrink-0">
                <User className="w-8 h-8 md:w-10 md:h-10 text-sage-100" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-normal text-black mb-1 md:mb-2 tracking-tight">
                  {profile?.full_name || 'User'}
                </h1>
                <p className="text-sm md:text-base text-neutral-600 mb-1 md:mb-2">{user?.email}</p>
                <p className="text-xs md:text-sm text-neutral-500">
                  Member since {profile?.created_at ? formatDate(profile.created_at) : 'N/A'}
                </p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center justify-center gap-2 px-5 md:px-6 py-2 bg-sage-50 text-black rounded-sm hover:bg-sage-100/20 transition-all duration-300 font-normal text-xs md:text-sm self-start md:self-center"
            >
              <LogOut className="w-3 h-3 md:w-4 md:h-4" />
              Sign Out
            </button>
          </div>
        </motion.div>

        {/* Profile Information Section */}
        {profile && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6 md:mb-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 md:gap-4 mb-4 md:mb-6">
              <h2 className="text-xl sm:text-2xl md:text-3xl font-normal text-black tracking-tight">Profile Information</h2>
              <button
                onClick={() => navigate('/onboarding')}
                className="flex items-center justify-center gap-2 px-5 md:px-6 py-2 bg-sage-50 text-black rounded-sm hover:bg-sage-100/20 transition-all duration-300 font-normal text-xs md:text-sm self-start sm:self-center"
              >
                <Edit3 className="w-3 h-3 md:w-4 md:h-4" />
                Edit Profile
              </button>
            </div>

            {/* Onboarding Status Note */}
            {!profile.onboarding_completed && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="mt-4 md:mt-6 glass-card p-4 md:p-6 border-l-4 border-sage-100"
              >
                <div className="flex items-start gap-2 md:gap-3">
                  <div className="w-7 h-7 md:w-8 md:h-8 bg-sage-50 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 md:mt-1">
                    <Target className="w-3 h-3 md:w-4 md:h-4 text-sage-100" />
                  </div>
                  <div>
                    <h4 className="text-sm md:text-base font-normal text-black mb-1 md:mb-2">Complete Your Profile</h4>
                    <p className="text-xs md:text-sm text-neutral-600 leading-relaxed mb-3 md:mb-4">
                      Add your demographic information to get personalized, accurate facial analysis results based on your ethnic background, age, and health goals.
                    </p>
                    <button
                      onClick={() => navigate('/onboarding')}
                      className="px-5 md:px-6 py-2 btn-glass text-xs md:text-sm"
                    >
                      Complete Profile
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Stats Overview - Shade 2 containers */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 mb-8"
        >
          <div className="glass-card p-4 md:p-6">
            <div className="flex items-center gap-2 md:gap-3 mb-3 md:mb-4">
              <div className="w-8 h-8 md:w-10 md:h-10 bg-sage-50 rounded-sm flex items-center justify-center flex-shrink-0">
                <FileText className="w-4 h-4 md:w-5 md:h-5 text-sage-100" />
              </div>
              <h3 className="text-xs md:text-sm font-normal text-neutral-600 uppercase tracking-wider">Total Reports</h3>
            </div>
            <p className="text-3xl md:text-4xl font-normal text-black">{reports.length}</p>
          </div>

          <div className="glass-card p-4 md:p-6">
            <div className="flex items-center gap-2 md:gap-3 mb-3 md:mb-4">
              <div className="w-8 h-8 md:w-10 md:h-10 bg-sage-50 rounded-sm flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-sage-100" />
              </div>
              <h3 className="text-xs md:text-sm font-normal text-neutral-600 uppercase tracking-wider">Latest Score</h3>
            </div>
            <p className="text-3xl md:text-4xl font-normal text-black">
              {reports[0]?.overall_score != null ? (reports[0].overall_score / 10).toFixed(1) : 'N/A'}
            </p>
          </div>

          <div className="glass-card p-4 md:p-6 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2 md:gap-3 mb-3 md:mb-4">
              <div className="w-8 h-8 md:w-10 md:h-10 bg-sage-50 rounded-sm flex items-center justify-center flex-shrink-0">
                <Calendar className="w-4 h-4 md:w-5 md:h-5 text-sage-100" />
              </div>
              <h3 className="text-xs md:text-sm font-normal text-neutral-600 uppercase tracking-wider">Last Analysis</h3>
            </div>
            <p className="text-lg md:text-xl font-normal text-black">
              {reports[0]?.created_at ? formatDate(reports[0].created_at) : 'N/A'}
            </p>
          </div>
        </motion.div>

        {/* Weekly Check-In Dashboard - Collapsible */}
        <div className="space-y-4 mb-8">
          {/* Streak Widget - Collapsible */}
          <CollapsibleWidgetSection
            title="Weekly Check-In Streak"
            icon={<Flame className="w-5 h-5 md:w-6 md:h-6 text-orange-500" />}
            preview={
              <span>
                {streakData.currentStreak > 0 
                  ? `🔥 ${streakData.currentStreak} week${streakData.currentStreak > 1 ? 's' : ''} streak`
                  : 'Start your consistency journey'}
              </span>
            }
            badge={streakData.currentStreak > 0 ? `${streakData.currentStreak}🔥` : undefined}
            defaultExpanded={false}
          >
            <StreakWidget
              currentStreak={streakData.currentStreak}
              bestStreak={streakData.bestStreak}
              totalCheckIns={streakData.totalCheckIns}
              lastCheckIn={streakData.lastCheckIn}
            />
          </CollapsibleWidgetSection>

          {/* Next Check-In - Collapsible */}
          <CollapsibleWidgetSection
            title="Next Check-In"
            icon={<Clock className="w-5 h-5 md:w-6 md:h-6 text-blue-600" />}
            preview={<span>📅 Every Sunday at 11:00 AM</span>}
            defaultExpanded={false}
          >
            <NextCheckInCountdown reportId={reports[0]?.id || null} />
          </CollapsibleWidgetSection>

          {/* Check-In History - Collapsible */}
          <CollapsibleWidgetSection
            title="Check-In History"
            icon={<History className="w-5 h-5 md:w-6 md:h-6 text-purple-600" />}
            preview={
              <span>
                {checkIns.length > 0 
                  ? `${checkIns.length} check-in${checkIns.length > 1 ? 's' : ''} completed`
                  : 'No check-ins yet'}
              </span>
            }
            badge={checkIns.length > 0 ? `${checkIns.length}` : undefined}
            defaultExpanded={false}
          >
            <CheckInHistory checkIns={checkIns} />
          </CollapsibleWidgetSection>

          {/* Progress Photos - Collapsible */}
          <CollapsibleWidgetSection
            title="Progress Gallery"
            icon={<Camera className="w-5 h-5 md:w-6 md:h-6 text-green-600" />}
            preview={
              <span>
                {checkIns.filter(c => c.photo_url).length > 0
                  ? `📸 ${checkIns.filter(c => c.photo_url).length} photo${checkIns.filter(c => c.photo_url).length > 1 ? 's' : ''}`
                  : 'No photos yet'}
              </span>
            }
            badge={checkIns.filter(c => c.photo_url).length > 0 ? `${checkIns.filter(c => c.photo_url).length}` : undefined}
            defaultExpanded={false}
          >
            <ProgressPhotoGallery 
              photos={checkIns
                .filter(c => c.photo_url)
                .map(c => ({
                  id: c.id,
                  photo_url: c.photo_url!,
                  check_in_date: c.check_in_date,
                  week_number: c.week_number
                }))
              }
            />
          </CollapsibleWidgetSection>
        </div>

        {/* Reports Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 md:gap-4 mb-6 md:mb-8">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-normal text-black tracking-tight">Analysis History</h2>
            <button
              onClick={() => navigate('/analysis')}
              className="px-6 md:px-8 py-2 md:py-3 btn-glass text-sm md:text-base self-start sm:self-center"
            >
              New Analysis
            </button>
          </div>

          {reports.length === 0 ? (
            <div className="glass-card p-8 md:p-12 text-center">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-sage-50 rounded-full flex items-center justify-center mx-auto mb-4 md:mb-6">
                <FileText className="w-6 h-6 md:w-8 md:h-8 text-sage-100" />
              </div>
              <h3 className="text-xl md:text-2xl font-normal text-black mb-2 md:mb-3 tracking-tight">No Reports Yet</h3>
              <p className="text-sm md:text-base text-neutral-600 mb-6 md:mb-8 max-w-md mx-auto leading-relaxed">
                Start by uploading a photo to get your first facial analysis
              </p>
              <button
                onClick={() => navigate('/analysis')}
                className="px-6 md:px-8 py-2 md:py-3 btn-glass text-sm md:text-base"
              >
                Get Started
              </button>
            </div>
          ) : (
            <div className="space-y-3 md:space-y-4">
              {reports.map((report, idx) => (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 + idx * 0.05 }}
                  className="glass-card p-4 md:p-6 cursor-pointer group"
                  onClick={() => handleViewReport(report.id)}
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 md:gap-6">
                      {/* Score display - Glass Sage */}
                      <div className="glass-card-sage p-4 md:p-6 text-center min-w-[100px] md:min-w-[120px]">
                        <div className="text-3xl md:text-4xl font-normal text-black mb-1 md:mb-2">
                          {(report.overall_score / 10).toFixed(1)}
                        </div>
                        <div className="text-xs text-neutral-600 uppercase tracking-wider">Overall</div>
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 md:mb-3">
                          <Calendar className="w-3 h-3 md:w-4 md:h-4 text-neutral-500" />
                          <span className="text-xs md:text-sm text-neutral-600">
                            {formatDate(report.created_at)}
                          </span>
                        </div>

                      <div className="flex flex-wrap gap-3 md:gap-4 text-xs md:text-sm">
                          {report.attractiveness_score != null && (
                            <span className="text-neutral-600">
                              Attractiveness: <strong className="font-normal text-black">{(report.attractiveness_score / 10).toFixed(1)}</strong>
                            </span>
                          )}
                          {report.facial_harmony != null && (
                            <span className="text-neutral-600">
                              Harmony: <strong className="font-normal text-black">{(report.facial_harmony / 10).toFixed(1)}</strong>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-neutral-600 group-hover:text-black transition-colors self-start md:self-center">
                      <Eye className="w-4 h-4 md:w-5 md:h-5" />
                      <span className="text-xs md:text-sm font-normal">View Details</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

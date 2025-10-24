import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { reportsService } from '../services/supabaseClient';
import { User, LogOut, FileText, Calendar, TrendingUp, Eye } from 'lucide-react';

interface Report {
  id: string;
  created_at: string;
  overall_score: number;
  percentile?: number;
  attractiveness_score?: number;
  facial_harmony?: number;
  skin_quality?: number;
}

export function UserProfile() {
  const { user, profile, signOut, loading: authLoading } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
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
    setLoading(false);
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
      <div className="max-w-7xl mx-auto px-6 py-12 relative z-10">
        {/* Profile Header - Glass */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8 md:p-10 mb-8"
        >
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="w-20 h-20 bg-sage-50 rounded-full flex items-center justify-center flex-shrink-0">
                <User className="w-10 h-10 text-sage-100" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-normal text-black mb-2 tracking-tight">
                  {profile?.full_name || 'User'}
                </h1>
                <p className="text-base text-neutral-600 mb-2">{user?.email}</p>
                <p className="text-sm text-neutral-500">
                  Member since {profile?.created_at ? formatDate(profile.created_at) : 'N/A'}
                </p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center justify-center gap-2 px-6 py-2 bg-sage-50 text-black rounded-sm hover:bg-sage-100/20 transition-all duration-300 font-normal text-sm self-start md:self-center"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </motion.div>

        {/* Stats Overview - Shade 2 containers */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-8"
        >
          <div className="glass-card p-6 md:p-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-sage-50 rounded-sm flex items-center justify-center">
                <FileText className="w-5 h-5 text-sage-100" />
              </div>
              <h3 className="text-sm font-normal text-neutral-600 uppercase tracking-wider">Total Reports</h3>
            </div>
            <p className="text-4xl font-normal text-black">{reports.length}</p>
          </div>
          
          <div className="glass-card p-6 md:p-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-sage-50 rounded-sm flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-sage-100" />
              </div>
              <h3 className="text-sm font-normal text-neutral-600 uppercase tracking-wider">Latest Score</h3>
            </div>
            <p className="text-4xl font-normal text-black">
              {reports[0]?.overall_score != null ? (reports[0].overall_score / 10).toFixed(1) : 'N/A'}
            </p>
          </div>
          
          <div className="glass-card p-6 md:p-8 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-sage-50 rounded-sm flex items-center justify-center">
                <Calendar className="w-5 h-5 text-sage-100" />
              </div>
              <h3 className="text-sm font-normal text-neutral-600 uppercase tracking-wider">Last Analysis</h3>
            </div>
            <p className="text-xl font-normal text-black">
              {reports[0]?.created_at ? formatDate(reports[0].created_at) : 'N/A'}
            </p>
          </div>
        </motion.div>

        {/* Reports Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <h2 className="text-2xl sm:text-3xl font-normal text-black tracking-tight">Analysis History</h2>
            <button
              onClick={() => navigate('/analysis')}
              className="px-8 py-3 btn-glass text-base self-start sm:self-center"
            >
              New Analysis
            </button>
          </div>

          {reports.length === 0 ? (
            <div className="glass-card p-12 md:p-16 text-center">
              <div className="w-16 h-16 bg-sage-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <FileText className="w-8 h-8 text-sage-100" />
              </div>
              <h3 className="text-2xl font-normal text-black mb-3 tracking-tight">No Reports Yet</h3>
              <p className="text-base text-neutral-600 mb-8 max-w-md mx-auto leading-relaxed">
                Start by uploading a photo to get your first facial analysis
              </p>
              <button
                onClick={() => navigate('/analysis')}
                className="px-8 py-3 btn-glass text-base"
              >
                Get Started
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((report, idx) => (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + idx * 0.05 }}
                  className="glass-card p-6 md:p-8 cursor-pointer group"
                  onClick={() => handleViewReport(report.id)}
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                      {/* Score display - Glass Sage */}
                      <div className="glass-card-sage p-6 text-center min-w-[120px]">
                        <div className="text-4xl font-normal text-black mb-2">
                          {(report.overall_score / 10).toFixed(1)}
                        </div>
                        <div className="text-xs text-neutral-600 uppercase tracking-wider">Overall</div>
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-3">
                          <Calendar className="w-4 h-4 text-neutral-500" />
                          <span className="text-sm text-neutral-600">
                            {formatDate(report.created_at)}
                          </span>
                        </div>
                        
                      <div className="flex flex-wrap gap-4 text-sm">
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
                      <Eye className="w-5 h-5" />
                      <span className="text-sm font-normal">View Details</span>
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

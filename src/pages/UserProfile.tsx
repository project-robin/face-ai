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
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-neutral-200 rounded-lg p-8 mb-8 shadow-sm"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 bg-neutral-100 rounded-full flex items-center justify-center">
                <User className="w-10 h-10 text-neutral-600" />
              </div>
              <div>
                <h1 className="text-3xl font-normal text-black mb-2">
                  {profile?.full_name || 'User'}
                </h1>
                <p className="text-neutral-600">{user?.email}</p>
                <p className="text-sm text-neutral-500 mt-2">
                  Member since {profile?.created_at ? formatDate(profile.created_at) : 'N/A'}
                </p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 border border-neutral-300 rounded-lg text-neutral-700 hover:bg-neutral-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </motion.div>

        {/* Stats Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
        >
          <div className="bg-white border border-neutral-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <FileText className="w-5 h-5 text-neutral-600" />
              <h3 className="text-sm font-normal text-neutral-600">Total Reports</h3>
            </div>
            <p className="text-3xl font-normal text-black">{reports.length}</p>
          </div>
          
          <div className="bg-white border border-neutral-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-5 h-5 text-neutral-600" />
              <h3 className="text-sm font-normal text-neutral-600">Latest Score</h3>
            </div>
            <p className="text-3xl font-normal text-black">
              {reports[0]?.overall_score?.toFixed(1) || 'N/A'}
            </p>
          </div>
          
          <div className="bg-white border border-neutral-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <Calendar className="w-5 h-5 text-neutral-600" />
              <h3 className="text-sm font-normal text-neutral-600">Last Analysis</h3>
            </div>
            <p className="text-lg font-normal text-black">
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
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-normal text-black">Analysis History</h2>
            <button
              onClick={() => navigate('/upload')}
              className="px-6 py-2 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors"
            >
              New Analysis
            </button>
          </div>

          {reports.length === 0 ? (
            <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-12 text-center">
              <FileText className="w-12 h-12 text-neutral-400 mx-auto mb-4" />
              <h3 className="text-xl font-normal text-black mb-2">No Reports Yet</h3>
              <p className="text-neutral-600 mb-6">
                Start by uploading a photo to get your first facial analysis
              </p>
              <button
                onClick={() => navigate('/upload')}
                className="px-6 py-3 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors"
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
                  className="bg-white border border-neutral-200 rounded-lg p-6 hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleViewReport(report.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <div className="text-3xl font-normal text-black mb-1">
                          {report.overall_score.toFixed(1)}
                        </div>
                        <div className="text-xs text-neutral-500">Overall</div>
                      </div>
                      
                      <div className="border-l border-neutral-200 pl-6">
                        <div className="flex items-center gap-2 mb-2">
                          <Calendar className="w-4 h-4 text-neutral-500" />
                          <span className="text-sm text-neutral-600">
                            {formatDate(report.created_at)}
                          </span>
                        </div>
                        
                        <div className="flex gap-4 text-sm">
                          {report.attractiveness_score && (
                            <span className="text-neutral-600">
                              Attractiveness: {report.attractiveness_score.toFixed(1)}
                            </span>
                          )}
                          {report.facial_harmony && (
                            <span className="text-neutral-600">
                              Harmony: {report.facial_harmony.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-neutral-600 hover:text-black transition-colors">
                      <Eye className="w-5 h-5" />
                      <span className="text-sm">View Details</span>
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

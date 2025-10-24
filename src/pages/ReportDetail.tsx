import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { reportsService } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, Calendar } from 'lucide-react';
import { ResultsView } from '../components/ResultsView';

export function ReportDetail() {
  const { reportId } = useParams<{ reportId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (reportId) {
      loadReport();
    }
  }, [reportId, user, navigate]);

  const loadReport = async () => {
    if (!reportId || !user) return;

    setLoading(true);
    const { data, error } = await reportsService.getReport(reportId, user.id);
    
    if (error) {
      setError('Failed to load report');
    } else if (data) {
      setReport(data);
    }
    
    setLoading(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-neutral-600">Loading report...</p>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <div className="bg-red-50 border border-red-200 rounded-lg p-8">
            <h2 className="text-2xl font-normal text-black mb-4">Report Not Found</h2>
            <p className="text-neutral-600 mb-6">
              {error || 'This report could not be found or you do not have access to it.'}
            </p>
            <button
              onClick={() => navigate('/profile')}
              className="px-6 py-2 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors"
            >
              Back to Profile
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Convert database report to ResultsView format
  const analysisResults = report.analysis_data;

  return (
    <div className="min-h-screen bg-liquid">
      <div className="max-w-7xl mx-auto px-6 py-12 relative z-10">
        {/* Header - Glass */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8 md:p-10 mb-8"
        >
          <button
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2 px-4 py-2 bg-sage-50 text-black rounded-sm hover:bg-sage-100/20 transition-all duration-300 mb-6 font-normal text-sm"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Profile
          </button>

          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div className="flex-1">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-normal text-black mb-4 tracking-tight leading-tight">
                Analysis Report
              </h1>
              <div className="flex items-center gap-2 text-neutral-600">
                <Calendar className="w-5 h-5" />
                <span className="text-base">{formatDate(report.created_at)}</span>
              </div>
            </div>
            
            {/* Score display - Glass Sage */}
            <div className="glass-card-sage p-8 text-center min-w-[160px]">
              <div className="text-5xl font-normal text-black mb-2">
                {report.overall_score != null ? (report.overall_score / 10).toFixed(1) : 'N/A'}
              </div>
              <div className="text-sm text-neutral-600 uppercase tracking-wider">Overall Score</div>
            </div>
          </div>
        </motion.div>

        {/* Results */}
        {analysisResults && (
          <ResultsView 
            results={analysisResults} 
            onReset={() => navigate('/analysis')}
          />
        )}
      </div>
    </div>
  );
}

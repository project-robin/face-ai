import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { reportsService } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, Calendar } from 'lucide-react';
import { ResultsView } from '../components/ResultsView';
import { ImageDisplay } from '../components/ImageDisplay';
import { ComingSoonModal } from '../components/ComingSoonModal';
import { AdaptivePlaybookPanel } from '../components/AdaptivePlaybookPanel';
import { TransformationView } from '../components/TransformationView';
import { DemographicsSummaryCard } from '../components/insights/DemographicsSummaryCard';
import type { AdaptivePlaybook } from '../types/playbook';
import type { AnalysisResult } from '../services/geminiService';

type TabType = 'analysis' | 'playbook' | 'transformation' | 'timeline' | 'products' | 'community' | 'forecast';

export function ReportDetail() {
  const { reportId } = useParams<{ reportId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('analysis');
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [comingSoonFeature, setComingSoonFeature] = useState('');
  const [transformations, setTransformations] = useState<any[]>([]);

  const loadTransformations = useCallback(async (reportId: string) => {
    try {
      const { data, error } = await reportsService.getTransformationsByReportId(reportId);

      if (error) {
        console.error('[ReportDetail] Failed to load transformations:', error);
        // Don't set error state - transformations are optional
      } else if (data) {
        setTransformations(data);
        console.log('[ReportDetail] Loaded transformations:', data.length);
      }
    } catch (err) {
      console.error('[ReportDetail] Exception loading transformations:', err);
      // Don't set error state - transformations are optional
    }
  }, []);

  const loadReport = useCallback(async () => {
    if (!reportId || !user) return;

    try {
      setLoading(true);
      setError(null);

      const { data, error } = await reportsService.getReport(reportId, user.id);

      if (error) {
        console.error('[ReportDetail] Load error:', error);
        setError('Failed to load report');
      } else if (data) {
        setReport(data);
        // Load transformations for this report
        await loadTransformations(reportId);
      } else {
        setError('Report not found');
      }
    } catch (err) {
      console.error('[ReportDetail] Exception:', err);
      setError('An error occurred while loading the report');
    } finally {
      setLoading(false);
    }
  }, [reportId, user, loadTransformations]);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (reportId) {
      loadReport();
    }
  }, [reportId, user, loadReport]);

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
  const analysisResults = report.analysis_data as AnalysisResult | null;
  const savedPlaybook: AdaptivePlaybook | null = report.playbook_data;
  const reportDemographics = analysisResults?.demographics ?? null;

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

        {/* Original Image Display */}
        {analysisResults && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Image Display */}
              {report.image_url && (
                <div className="lg:col-span-1">
                  <h3 className="text-lg font-normal text-black mb-4">Original Photo</h3>
                  <ImageDisplay
                    imageUrl={report.image_url}
                    alt="Analysis photo"
                    showControls={true}
                  />
                </div>
              )}

              {/* Quick Stats */}
              <div className="lg:col-span-2 grid grid-cols-2 gap-4">
                <div className="glass-card p-5">
                  <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Overall Score</p>
                  <p className="text-3xl font-normal text-black">{(report.overall_score / 10).toFixed(1)}/10</p>
                  <p className="text-sm text-neutral-600 mt-1">{report.percentile}th percentile</p>
                </div>
                <div className="glass-card p-5">
                  <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Attractiveness</p>
                  <p className="text-3xl font-normal text-black">{(report.attractiveness_score / 10).toFixed(1)}/10</p>
                  <p className="text-sm text-neutral-600 mt-1">Sexual appeal</p>
                </div>
                <div className="glass-card p-5">
                  <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Facial Harmony</p>
                  <p className="text-3xl font-normal text-black">{(report.facial_harmony / 10).toFixed(1)}/10</p>
                  <p className="text-sm text-neutral-600 mt-1">Symmetry & balance</p>
                </div>
                <div className="glass-card p-5">
                  <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Skin Quality</p>
                  <p className="text-3xl font-normal text-black">{(report.skin_quality / 10).toFixed(1)}/10</p>
                  <p className="text-sm text-neutral-600 mt-1">Texture & clarity</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {reportDemographics && (
          <div className="max-w-7xl mx-auto px-6 pb-8">
            <DemographicsSummaryCard status="success" detection={reportDemographics} />
          </div>
        )}

        {/* Tab Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-2 flex flex-wrap gap-2 mb-8"
        >
          <TabButton active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')}>
            Analysis
          </TabButton>
          {savedPlaybook && (
            <TabButton active={activeTab === 'playbook'} onClick={() => setActiveTab('playbook')}>
              Adaptive Playbook
            </TabButton>
          )}
          {transformations.length > 0 && (
            <TabButton active={activeTab === 'transformation'} onClick={() => setActiveTab('transformation')}>
              Transformation
            </TabButton>
          )}
          <TabButton active={false} onClick={() => { setComingSoonFeature('Timeline Simulator'); setShowComingSoon(true); }} locked>
            Timeline Simulator
          </TabButton>
          <TabButton active={false} onClick={() => { setComingSoonFeature('Product Marketplace'); setShowComingSoon(true); }} locked>
            Products
          </TabButton>
          <TabButton active={false} onClick={() => { setComingSoonFeature('Community Hub'); setShowComingSoon(true); }} locked>
            Community
          </TabButton>
          <TabButton active={false} onClick={() => { setComingSoonFeature('Aging Forecaster'); setShowComingSoon(true); }} locked>
            Aging Forecast
          </TabButton>
        </motion.div>

        {/* Tab Content */}
        {activeTab === 'analysis' && analysisResults && (
          <ResultsView
            results={analysisResults}
            onReset={() => navigate('/analysis')}
          />
        )}
        {activeTab === 'playbook' && savedPlaybook && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <AdaptivePlaybookPanel playbook={savedPlaybook} reportId={reportId} />
          </motion.div>
        )}
        {activeTab === 'transformation' && transformations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <TransformationView
              transformationData={transformations[0]}
              onClose={() => setActiveTab('analysis')}
            />
          </motion.div>
        )}
      </div>

      <ComingSoonModal 
        isOpen={showComingSoon} 
        onClose={() => setShowComingSoon(false)} 
        featureName={comingSoonFeature}
      />
    </div>
  );
}

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  locked?: boolean;
}

function TabButton({ active, onClick, children, locked }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-sm text-sm font-normal transition-all flex items-center gap-2 ${
        active 
          ? 'bg-black text-white' 
          : locked
          ? 'bg-transparent text-neutral-400 hover:bg-sage-50 cursor-pointer'
          : 'bg-transparent text-neutral-600 hover:bg-sage-50'
      }`}
    >
      {children}
      {locked && <span className="text-xs opacity-60">🔒</span>}
    </button>
  );
}

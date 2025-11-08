import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { reportsService } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, Calendar, Scan } from 'lucide-react';
import { ResultsView } from '../components/ResultsView';
import { SignatureResultsView } from '../components/SignatureResults';
import { ImageDisplay } from '../components/ImageDisplay';
import { ComingSoonModal } from '../components/ComingSoonModal';
import { AdaptivePlaybookPanel } from '../components/AdaptivePlaybookPanel';
import { TransformationView } from '../components/TransformationView';
import { DemographicsSummaryCard } from '../components/insights/DemographicsSummaryCard';
import { AestheticJourneySection } from '../components/insights/AestheticJourneySection';
import { StyleIntelligenceHeader } from '../components/insights/StyleIntelligenceHeader';
import { LandmarkVisualization } from '../components/LandmarkVisualization';
import { buildAdaptivePlaybook, buildAdaptivePlaybookFromSignature } from '../utils/playbookBuilder';
import type { AdaptivePlaybook } from '../types/playbook';
import type { AnalysisResult } from '../services/geminiService';
import type { SignatureAnalysis } from '../types/signature';
import type { DemographicDetection } from '../services/demographicsService';

type TabType = 'analysis' | 'signature' | 'playbook' | 'transformation' | 'timeline' | 'products' | 'community' | 'forecast';

// Type guards for combined/signature/legacy analysis
function isCombinedAnalysis(analysis: any): boolean {
  return analysis && typeof analysis === 'object' && 
    'legacy' in analysis && 'signature' in analysis;
}

function isSignatureAnalysis(analysis: any): analysis is SignatureAnalysis {
  return analysis && typeof analysis === 'object' && 
    'aestheticArchetype' in analysis && 
    'signatureTraits' in analysis;
}

function extractAnalysisFormat(analysis: any): { 
  legacy: AnalysisResult | null; 
  signature: SignatureAnalysis | null 
} {
  if (isCombinedAnalysis(analysis)) {
    return { legacy: analysis.legacy, signature: analysis.signature };
  }
  if (isSignatureAnalysis(analysis)) {
    return { legacy: null, signature: analysis };
  }
  return { legacy: analysis as AnalysisResult, signature: null };
}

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
  const hasSetInitialTab = useRef(false);
  const [showLandmarkViz, setShowLandmarkViz] = useState(false);
  const [faceLandmarks, setFaceLandmarks] = useState<number[][] | null>(null);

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
        
        // Load landmarks from database if available
        if (data.face_shape_landmarks && Array.isArray(data.face_shape_landmarks)) {
          setFaceLandmarks(data.face_shape_landmarks as number[][]);
          console.log('[ReportDetail] Loaded', data.face_shape_landmarks.length, 'landmarks from database');
        }
        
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

  // Convert database report to ResultsView format - MUST BE BEFORE CONDITIONAL RETURNS
  const analysisResults = report?.analysis_data as AnalysisResult | null;
  const savedPlaybook: AdaptivePlaybook | null = report?.playbook_data;
  
  // CRITICAL: Merge database face_shape columns with demographics from analysis_data
  // Single source of truth rules:
  // 1) Database face_shape* columns (MediaPipe-derived) are authoritative when present.
  // 2) Otherwise fall back to analysis_data.demographics.faceShape (from canonical snapshot).
  // 3) For legacy/partial rows ONLY, fall back to signature.faceShape for display, to match Results.
  const reportDemographics = useMemo(() => {
    if (!analysisResults && !report) return null;

    const existingDemographics = (analysisResults?.demographics || {}) as Partial<DemographicDetection>;

    // Authoritative DB columns written by ResultsPage.saveResults via buildReportSnapshot
    const dbFaceShape = report?.face_shape ?? null;
    const dbFaceShapeConfidence = report?.face_shape_confidence ?? null;
    const dbFaceShapeMeasurements = report?.face_shape_measurements;

    // Fallback from persisted demographics JSON
    const demographicsFaceShape = existingDemographics.faceShape ?? null;
    const demographicsFaceShapeConfidence = existingDemographics.faceShapeConfidence ?? null;
    const demographicsFaceShapeMeasurements = existingDemographics.faceShapeMeasurements;

    // Legacy-safe fallback: if neither DB nor demographics have faceShape,
    // but signature.faceShape exists, use it for DISPLAY ONLY to keep
    // Report view consistent with Results for older/partial records.
    let fallbackSignatureFaceShape: string | null = null;
    if (!dbFaceShape && !demographicsFaceShape && analysisResults) {
      const { signature } = extractAnalysisFormat(analysisResults);
      if (signature?.faceShape && typeof signature.faceShape === 'string') {
        fallbackSignatureFaceShape = signature.faceShape;
      }
    }

    const mergedDemographics: DemographicDetection = {
      ethnicity: existingDemographics.ethnicity ?? null,
      ethnicityConfidence: existingDemographics.ethnicityConfidence ?? null,
      skinType: existingDemographics.skinType ?? null,
      skinTypeConfidence: existingDemographics.skinTypeConfidence ?? null,
      fitzpatrickType: existingDemographics.fitzpatrickType ?? null,
      hairType: existingDemographics.hairType ?? null,
      hairTypeConfidence: existingDemographics.hairTypeConfidence ?? null,
      // Priority: DB columns -> demographics JSON -> legacy signature fallback -> null
      faceShape: dbFaceShape ?? demographicsFaceShape ?? fallbackSignatureFaceShape ?? null,
      faceShapeConfidence: dbFaceShapeConfidence ?? demographicsFaceShapeConfidence ?? null,
      faceShapeMeasurements: dbFaceShapeMeasurements ?? demographicsFaceShapeMeasurements,
      explanation: existingDemographics.explanation ?? null,
      reviewRecommended: existingDemographics.reviewRecommended ?? false,
    };

    console.log('[ReportDetail] Demographics merge:', {
      dbFaceShape,
      demographicsFaceShape,
      fallbackSignatureFaceShape,
      finalFaceShape: mergedDemographics.faceShape,
      reportId: report?.id,
    });

    // Return null only when truly no structured data exists (including no faceShape)
    const hasData =
      mergedDemographics.faceShape ||
      mergedDemographics.ethnicity ||
      mergedDemographics.skinType ||
      mergedDemographics.fitzpatrickType ||
      mergedDemographics.hairType ||
      mergedDemographics.faceShapeMeasurements ||
      mergedDemographics.explanation;

    return hasData ? mergedDemographics : null;
  }, [analysisResults, report]);

  // Smart default: Show Glow Signature tab by default when it exists (only on initial load)
  // Only auto-switch if there's NO legacy data (signature-only reports)
  useEffect(() => {
    if (report && analysisResults && !hasSetInitialTab.current) {
      const { legacy, signature } = extractAnalysisFormat(analysisResults);
      // Only switch to signature tab if there's no legacy data available
      if (!legacy && signature) {
        setActiveTab('signature');
      }
      hasSetInitialTab.current = true;
    }
  }, [report, analysisResults]);

  // Build playbook dynamically if not saved in database (for old reports)
  // MUST BE BEFORE CONDITIONAL RETURNS TO AVOID HOOKS VIOLATION
  const playbook = useMemo(() => {
    // Use saved playbook if available
    if (savedPlaybook) return savedPlaybook;

    // Otherwise build from analysis data
    if (!analysisResults) return null;

    // Handle combined analysis
    if (isCombinedAnalysis(analysisResults)) {
      const { legacy, signature } = analysisResults as unknown as { legacy: AnalysisResult | null; signature: SignatureAnalysis | null };
      if (legacy) {
        return buildAdaptivePlaybook(legacy);
      }
      if (signature) {
        return buildAdaptivePlaybookFromSignature(signature);
      }
      return null;
    }

    // Check if it's legacy analysis (has abs, topActions, etc.)
    if ('abs' in analysisResults && 'topActions' in analysisResults) {
      return buildAdaptivePlaybook(analysisResults as AnalysisResult);
    }

    // Check if it's signature analysis
    if ('aestheticArchetype' in analysisResults) {
      return buildAdaptivePlaybookFromSignature(analysisResults as SignatureAnalysis);
    }

    return null;
  }, [savedPlaybook, analysisResults]);

  // CONDITIONAL RETURNS MUST BE AFTER ALL HOOKS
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

  return (
    <div className="min-h-screen bg-liquid">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 relative z-10">
        {/* Header - Glass */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 sm:p-6 md:p-8 lg:p-10 mb-6 sm:mb-8"
        >
          <button
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2 px-3 py-2 sm:px-4 bg-sage-50 text-black rounded-sm hover:bg-sage-100/20 transition-all duration-300 mb-4 sm:mb-6 font-normal text-xs sm:text-sm"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            Back to Profile
          </button>

          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 sm:gap-6">
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-normal text-black mb-2 sm:mb-4 tracking-tight leading-tight">
                Analysis Report
              </h1>
              <div className="flex items-center gap-2 text-neutral-600">
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-sm sm:text-base">{formatDate(report.created_at)}</span>
              </div>
            </div>
            
            {/* Score display - Glass Sage */}
            <div className="glass-card-sage p-4 sm:p-6 md:p-8 text-center min-w-[120px] sm:min-w-[140px] md:min-w-[160px]">
              <div className="text-3xl sm:text-4xl md:text-5xl font-normal text-black mb-1 sm:mb-2">
                {report.overall_score != null ? (report.overall_score / 10).toFixed(1) : 'N/A'}
              </div>
              <div className="text-xs sm:text-sm text-neutral-600 uppercase tracking-wider">Overall Score</div>
            </div>
          </div>
        </motion.div>

        {/* Original Image Display */}
        {analysisResults && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6 sm:mb-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              {/* Image Display */}
              {report.image_url && (
                <div className="lg:col-span-1">
                  <h3 className="text-base sm:text-lg font-normal text-black mb-3 sm:mb-4">Original Photo</h3>
                  <ImageDisplay
                    imageUrl={report.image_url}
                    alt="Analysis photo"
                    showControls={true}
                  />
                </div>
              )}

              {/* Style Intelligence or Quick Stats */}
              <div className="lg:col-span-2">
                {(() => {
                  const { signature } = extractAnalysisFormat(analysisResults);
                  
                  if (signature) {
                    // Show Style Intelligence Header for signature analysis
                    return (
                      <StyleIntelligenceHeader
                        signature={signature}
                        demographics={reportDemographics}
                      />
                    );
                  }
                  
                  // Fallback to traditional score cards for legacy reports
                  return (
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <div className="glass-card p-3 sm:p-4 md:p-5">
                        <p className="text-[10px] sm:text-xs text-neutral-500 uppercase tracking-wider mb-1 sm:mb-2">Overall Score</p>
                        <p className="text-2xl sm:text-3xl font-normal text-black">{(report.overall_score / 10).toFixed(1)}/10</p>
                        <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 sm:mt-1">{report.percentile}th percentile</p>
                      </div>
                      <div className="glass-card p-3 sm:p-4 md:p-5">
                        <p className="text-[10px] sm:text-xs text-neutral-500 uppercase tracking-wider mb-1 sm:mb-2">Attractiveness</p>
                        <p className="text-2xl sm:text-3xl font-normal text-black">{(report.attractiveness_score / 10).toFixed(1)}/10</p>
                        <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 sm:mt-1">Sexual appeal</p>
                      </div>
                      <div className="glass-card p-3 sm:p-4 md:p-5">
                        <p className="text-[10px] sm:text-xs text-neutral-500 uppercase tracking-wider mb-1 sm:mb-2">Facial Harmony</p>
                        <p className="text-2xl sm:text-3xl font-normal text-black">{(report.facial_harmony / 10).toFixed(1)}/10</p>
                        <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 sm:mt-1">Symmetry & balance</p>
                      </div>
                      <div className="glass-card p-3 sm:p-4 md:p-5">
                        <p className="text-[10px] sm:text-xs text-neutral-500 uppercase tracking-wider mb-1 sm:mb-2">Skin Quality</p>
                        <p className="text-2xl sm:text-3xl font-normal text-black">{(report.skin_quality / 10).toFixed(1)}/10</p>
                        <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 sm:mt-1">Texture & clarity</p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </motion.div>
        )}

        {reportDemographics && (
          <div className="mb-6 sm:mb-8">
            <DemographicsSummaryCard status="success" detection={reportDemographics} />
            
            {/* Face Landmark Visualization Button */}
            {reportDemographics?.faceShape && faceLandmarks && faceLandmarks.length > 0 && report.image_url && (
              <div className="mt-4">
                <button
                  onClick={() => setShowLandmarkViz(true)}
                  className="glass-card px-6 py-4 w-full flex items-center justify-between hover:bg-sage-50/50 transition-colors group"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-sage-100 rounded-lg group-hover:bg-sage-200 transition-colors">
                      <Scan className="w-5 h-5 text-sage-700" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-medium text-black">View Face Landmarks</h3>
                      <p className="text-sm text-neutral-600 mt-0.5">
                        {faceLandmarks.length} MediaPipe landmarks detected • {reportDemographics.faceShape.charAt(0).toUpperCase() + reportDemographics.faceShape.slice(1)} shape
                      </p>
                    </div>
                  </div>
                  <svg className="w-5 h-5 text-neutral-400 group-hover:text-sage-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Your Aesthetic Journey - Standalone Section */}
        {analysisResults && (() => {
          const { legacy, signature } = extractAnalysisFormat(analysisResults);
          return (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <AestheticJourneySection
                results={legacy}
                signatureAnalysis={signature}
              />
            </motion.div>
          );
        })()}

        {/* Tab Navigation - Mobile & Desktop Visible */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-1.5 sm:p-2 mb-6 sm:mb-8"
        >
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {(() => {
              const { signature } = extractAnalysisFormat(analysisResults);
              return signature ? (
                <TabButton active={activeTab === 'signature'} onClick={() => setActiveTab('signature')}>
                  Glow Signature
                </TabButton>
              ) : null;
            })()}
            <TabButton active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')}>
              Analysis
            </TabButton>
            {playbook && (
              <TabButton active={activeTab === 'playbook'} onClick={() => setActiveTab('playbook')}>
                Playbook
              </TabButton>
            )}
            {transformations.length > 0 && (
              <TabButton active={activeTab === 'transformation'} onClick={() => setActiveTab('transformation')}>
                Transform
              </TabButton>
            )}
            <TabButton active={false} onClick={() => { setComingSoonFeature('Timeline Simulator'); setShowComingSoon(true); }} locked>
              Timeline
            </TabButton>
            <TabButton active={false} onClick={() => { setComingSoonFeature('Product Marketplace'); setShowComingSoon(true); }} locked>
              Products
            </TabButton>
            <TabButton active={false} onClick={() => { setComingSoonFeature('Community Hub'); setShowComingSoon(true); }} locked>
              Community
            </TabButton>
            <TabButton active={false} onClick={() => { setComingSoonFeature('Aging Forecaster'); setShowComingSoon(true); }} locked>
              Aging
            </TabButton>
          </div>
        </motion.div>

        {/* Tab Content */}
        {activeTab === 'analysis' && analysisResults && (() => {
          const { legacy, signature } = extractAnalysisFormat(analysisResults);
          
          if (legacy) {
            return (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <ResultsView
                  results={legacy}
                  onReset={() => navigate('/analysis')}
                />
              </motion.div>
            );
          } else if (signature) {
            // Redirect to signature tab if only signature exists
            return (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-card p-8 text-center"
              >
                <p className="text-neutral-600 mb-4">
                  View your signature analysis in the{' '}
                  <button 
                    onClick={() => setActiveTab('signature')} 
                    className="text-black underline font-medium hover:text-neutral-700 transition-colors"
                  >
                    Glow Signature
                  </button>{' '}
                  tab.
                </p>
              </motion.div>
            );
          }
          return null;
        })()}
        {activeTab === 'signature' && analysisResults && (() => {
          const { signature } = extractAnalysisFormat(analysisResults);
          
          if (signature) {
            return (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <SignatureResultsView 
                  analysis={signature} 
                  userImage={report.image_url || ''}
                />
              </motion.div>
            );
          }
          return null;
        })()}
        {activeTab === 'playbook' && playbook && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <AdaptivePlaybookPanel playbook={playbook} reportId={reportId} />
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

      {/* Landmark Visualization Modal */}
      {showLandmarkViz && faceLandmarks && report.image_url && (
        <LandmarkVisualization
          imageUrl={report.image_url}
          landmarks={faceLandmarks}
          faceShape={reportDemographics?.faceShape || undefined}
          onClose={() => setShowLandmarkViz(false)}
        />
      )}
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
      className={`px-3 sm:px-4 md:px-5 py-2 sm:py-2.5 rounded-sm text-[11px] sm:text-xs font-normal transition-all flex items-center gap-1 sm:gap-1.5 whitespace-nowrap flex-shrink-0 snap-start ${
        active
          ? 'bg-black text-white shadow-sm'
          : locked
          ? 'bg-transparent text-neutral-400 hover:bg-sage-50/50 cursor-pointer'
          : 'bg-transparent text-neutral-600 hover:bg-sage-50'
      }`}
    >
      {children}
      {locked && <span className="text-[10px] opacity-60">🔒</span>}
    </button>
  );
}

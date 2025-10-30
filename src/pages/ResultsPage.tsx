import { useEffect, useMemo, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ResultsView } from '../components/ResultsView';
import { AnalysisResult } from '../services/geminiService';
import { useAuth } from '../contexts/AuthContext';
import { reportsService } from '../services/supabaseClient';
import { generateTransformation, checkTransformationCredits } from '../services/transformationService';
import { TransformationView } from '../components/TransformationView';
import { TimelineSimulator } from '../components/features/TimelineSimulator';
import { ProductMarketplace } from '../components/features/ProductMarketplace';
import { CommunityHub } from '../components/features/CommunityHub';
import { AgingForecaster } from '../components/features/AgingForecaster';
import { ImageDisplay } from '../components/ImageDisplay';
import { uploadAnalysisImage } from '../services/imageStorageService';
import { motion } from 'framer-motion';
import { ComingSoonModal } from '../components/ComingSoonModal';
import { AdaptivePlaybookPanel } from '../components/AdaptivePlaybookPanel';
import { buildAdaptivePlaybook } from '../utils/playbookBuilder';

type TabType = 'analysis' | 'playbook' | 'timeline' | 'products' | 'community' | 'forecast';

export function ResultsPage() {
  const location = useLocation() as any;
  const navigate = useNavigate();
  const { user } = useAuth();

  // CRITICAL: Always prioritize real API data from navigation state
  const results: AnalysisResult | undefined = location.state?.results;
  const originalImageFile: File | undefined = location.state?.originalImage;

  // CRITICAL: Track if we've already initiated a save to prevent React StrictMode double-saves
  // This useRef persists across re-renders and prevents duplicate database inserts
  const saveInitiatedRef = useRef(false);

  // Track previous results to detect when new analysis arrives
  // We use a ref to store the previous results object reference
  const previousResultsRef = useRef<AnalysisResult | undefined>(undefined);

  // Debug logging to verify data flow
  useEffect(() => {
    console.log('[ResultsPage] Received results:', {
      hasResults: !!results,
      resultsType: results ? 'real-api-data' : 'no-data',
      absScore: results?.abs,
      source: 'location.state.results'
    });
  }, [results]);

  // Reset save tracking when results change (new analysis)
  // CRITICAL: This effect detects when NEW results arrive and resets the save flag
  // It uses a ref to track previous results, ensuring the flag is only reset once per new analysis
  // The trick: we check if results changed AND if the ref hasn't been updated yet
  useEffect(() => {
    if (results && previousResultsRef.current !== results) {
      // New results detected - update ref and reset save state
      previousResultsRef.current = results;
      saveInitiatedRef.current = false;
      setSaved(false);
      setSaveError(null);
      console.log('[ResultsPage] New results detected - reset save state', { absScore: results.abs });
    }
  }, [results]);

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedReportId, setSavedReportId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('analysis');
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [comingSoonFeature, setComingSoonFeature] = useState('');
  const playbook = useMemo(() => (results ? buildAdaptivePlaybook(results) : null), [results]);
  
  // Transformation state
  const [showTransformation, setShowTransformation] = useState(false);
  const [transformationData, setTransformationData] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [creditsRemaining, setCreditsRemaining] = useState<number | null>(null);
  const [creditsUnlimited, setCreditsUnlimited] = useState(false);

  useEffect(() => {
    // Auto-save results to database if user is logged in
    // CRITICAL: Use saveInitiatedRef to prevent React StrictMode from causing duplicate saves
    // This ensures saveResults() is only called once per unique analysis result
    if (user && results && !saved && !saving && !saveInitiatedRef.current) {
      saveInitiatedRef.current = true;
      console.log('[ResultsPage] Initiating save for analysis');
      saveResults();
    }
  }, [user, results, saved, saving]);
  
  // Check credits on mount
  useEffect(() => {
    if (user) {
      checkTransformationCredits()
        .then(({ creditsRemaining, creditsUnlimited }) => {
          setCreditsRemaining(creditsRemaining);
          setCreditsUnlimited(creditsUnlimited);
        })
        .catch(error => {
          console.error('Failed to load credits:', error);
          setCreditsRemaining(0);
          setCreditsUnlimited(false);
        });
    } else {
      setCreditsRemaining(null);
      setCreditsUnlimited(false);
    }
  }, [user]);

  const saveResults = async () => {
    if (!user || !results || saved || saving) return;

    setSaving(true);
    setSaveError(null);
    try {
      // Extract scores from results
      const overallScore = results.abs || 0;
      const attractivenessScore = results.sexualAppeal || 0;
      const facialHarmony = results.shortTerm || 0;
      const skinQuality = results.longTerm || 0;
      const percentile = results.percentile;

      // Upload image to Supabase Storage (compressed)
      let imageUrl: string | undefined;
      if (originalImageFile) {
        try {
          console.log('[ResultsPage] Uploading image to Supabase Storage...');
          const uploadResult = await uploadAnalysisImage(originalImageFile, user.id);

          if (uploadResult.success && uploadResult.publicUrl) {
            imageUrl = uploadResult.publicUrl;
            console.log('[ResultsPage] Image uploaded successfully:', {
              url: imageUrl,
              path: uploadResult.path,
            });
          } else {
            console.error('[ResultsPage] Image upload failed:', uploadResult.error);
            // Fallback to base64 if upload fails
            try {
              imageUrl = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result as string);
                reader.onerror = reject;
                reader.readAsDataURL(originalImageFile);
              });
              console.log('[ResultsPage] Fallback: Using base64 storage');
            } catch (base64Error) {
              console.error('[ResultsPage] Base64 fallback also failed:', base64Error);
              // Continue without image - don't fail the save
            }
          }
        } catch (err) {
          console.error('[ResultsPage] Failed to upload image:', err);
          // Continue without image - don't fail the save
        }
      }

      const { data, error: saveError } = await reportsService.saveReport(user.id, {
        overall_score: overallScore,
        percentile,
        attractiveness_score: attractivenessScore,
        facial_harmony: facialHarmony,
        skin_quality: skinQuality,
        analysis_data: results,
        playbook_data: playbook, // Save adaptive playbook
        image_url: imageUrl, // Save Supabase Storage URL or base64 fallback
      });

      // CRITICAL: Check for save errors before marking as saved
      if (saveError) {
        console.error('[ResultsPage] Failed to save report to database:', saveError);
        throw new Error(`Failed to save analysis results: ${saveError.message || 'Unknown error'}`);
      }

      setSaved(true);
      if (data?.id) {
        setSavedReportId(data.id);
        console.log('[ResultsPage] Report saved with ID:', data.id, 'with image:', !!imageUrl);
      } else {
        console.warn('[ResultsPage] Report saved but no ID returned');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to save analysis results';
      console.error('[ResultsPage] Failed to save report:', error);
      setSaveError(errorMessage);
    } finally {
      setSaving(false);
    }
  };
  
  const handleGenerateTransformation = async () => {
    if (!results || !originalImageFile) {
      alert('Missing required data. Please re-upload your image.');
      return;
    }

    // CRITICAL: Ensure report is saved before generating transformation
    if (!savedReportId) {
      alert('Please wait for your analysis to be saved before generating a transformation.');
      return;
    }

    setIsGenerating(true);

    try {
      // Pass savedReportId so transformation is linked to the report
      const result = await generateTransformation(
        originalImageFile,
        results,
        savedReportId
      );

      if (result.success) {
        setTransformationData(result);
        setShowTransformation(true);
        setCreditsRemaining(result.creditsRemaining ?? null);
        setCreditsUnlimited(Boolean(result.creditsUnlimited));
        console.log('[ResultsPage] Transformation generated and saved with reportId:', savedReportId);
      } else {
        alert(result.error || 'Failed to generate transformation');
      }
    } catch (error) {
      console.error('Transformation error:', error);
      alert('Failed to generate transformation. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  if (!results) {
    return (
      <div className="max-w-2xl mx-auto bg-warning-50 border border-warning-200 rounded-2xl p-6">
        <p className="text-warning-900 font-semibold mb-3 text-lg">No results to display</p>
        <p className="text-sm text-neutral-700 mb-4">Start by uploading a photo.</p>
        <button onClick={() => navigate('/analysis')} className="px-4 py-2 bg-primary-600 text-white rounded-xl font-semibold shadow-soft-md hover:bg-primary-700">New Analysis</button>
      </div>
    );
  }

  return (
    <div>
      {user && saveError && (
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm text-red-700">{saveError}</span>
            </div>
            <button
              onClick={() => setSaveError(null)}
              className="text-sm text-red-700 hover:text-red-800 underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {user && saved && !saveError && (
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="text-sm text-green-700">Analysis saved to your profile</span>
            </div>
            <button
              onClick={() => navigate('/profile')}
              className="text-sm text-green-700 hover:text-green-800 underline"
            >
              View Profile
            </button>
          </div>
        </div>
      )}

      {/* Original Image Display */}
      {originalImageFile && (
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Image Display */}
            <div className="lg:col-span-1">
              <h3 className="text-lg font-normal text-black mb-4">Your Photo</h3>
              <ImageDisplay
                imageUrl={URL.createObjectURL(originalImageFile)}
                alt="Your uploaded photo"
                showControls={true}
              />
            </div>

            {/* Quick Stats */}
            <div className="lg:col-span-2 grid grid-cols-2 gap-4">
              <div className="glass-card p-5">
                <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Current Score</p>
                <p className="text-3xl font-normal text-black">{(results.abs / 10).toFixed(1)}/10</p>
                <p className="text-sm text-neutral-600 mt-1">{results.percentile}th percentile</p>
              </div>
              <div className="glass-card p-5">
                <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Short-Term Potential</p>
                <p className="text-3xl font-normal text-black">{(results.shortTerm / 10).toFixed(1)}/10</p>
                <p className="text-sm text-neutral-600 mt-1">3-6 months</p>
              </div>
              <div className="glass-card p-5">
                <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Max Potential</p>
                <p className="text-3xl font-normal text-black">{(results.longTerm / 10).toFixed(1)}/10</p>
                <p className="text-sm text-neutral-600 mt-1">6-12+ months</p>
              </div>
              <div className="glass-card p-5">
                <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Weak Link</p>
                <p className="text-lg font-normal text-black">{results.weakLink}</p>
                <p className="text-sm text-neutral-600 mt-1">Focus area</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {!showTransformation && originalImageFile && (
        <div className="max-w-7xl mx-auto px-6 py-6 relative z-10">
          <div className="glass-card-sage p-8 mb-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="flex-1">
                <span className="inline-block px-3 py-1 bg-sage-100 text-white text-xs uppercase tracking-wider rounded-sm mb-3">
                  Transformation Preview
                </span>
                <h3 className="text-2xl sm:text-3xl font-normal text-black mb-3 tracking-tight">
                  Visualize Your Potential
                </h3>
                <p className="text-base text-neutral-600 leading-relaxed">
                  Generate a photorealistic preview showing how you'd look after implementing these improvements.
                </p>
              </div>
              
              <div className="flex flex-col items-start md:items-end gap-4">
                <button
                  onClick={handleGenerateTransformation}
                  disabled={isGenerating || (!creditsUnlimited && creditsRemaining === 0)}
                  className="px-8 py-3 bg-black hover:bg-neutral-900 text-white font-normal rounded-sm transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-black w-full md:w-auto"
                >
                  {isGenerating ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Generating (10-20s)
                    </span>
                  ) : !creditsUnlimited && creditsRemaining === 0 ? (
                    'Daily Limit Reached'
                  ) : (
                    `Generate Preview`
                  )}
                </button>
                
                <div className="text-sm text-neutral-600 min-h-[1.25rem] flex items-center">
                  {creditsUnlimited ? (
                    <span>Unlimited development previews enabled</span>
                  ) : creditsRemaining !== null ? (
                    creditsRemaining > 0 ? (
                      <span>{creditsRemaining} {creditsRemaining === 1 ? 'credit' : 'credits'} remaining today</span>
                    ) : (
                      <span className="text-neutral-700">Upgrade to Premium for 50/day</span>
                    )
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {showTransformation && transformationData && (
        <TransformationView
          beforeImage={transformationData.originalImage}
          afterImage={transformationData.generatedImage}
          appliedImprovements={transformationData.appliedImprovements}
          onRegenerate={() => {
            setShowTransformation(false);
            setTransformationData(null);
          }}
        />
      )}
      
      {!showTransformation && (
        <>
          {/* Feature Tabs - only show if report is saved */}
          {results && (
            <div className="max-w-7xl mx-auto px-6 mb-8 relative z-10">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-2 flex flex-wrap gap-2"
              >
                <TabButton active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')}>
                  Analysis
                </TabButton>
                <TabButton active={activeTab === 'playbook'} onClick={() => setActiveTab('playbook')}>
                  Adaptive Playbook
                </TabButton>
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
            </div>
          )}

          {/* Tab Content */}
          {activeTab === 'analysis' && <ResultsView results={results} onReset={() => navigate('/analysis')} />}
          {activeTab === 'playbook' && playbook && (
            <div className="max-w-7xl mx-auto px-6 pb-12">
              <AdaptivePlaybookPanel playbook={playbook} reportId={savedReportId || undefined} />
            </div>
          )}
        </>
      )}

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

import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ResultsView } from '../components/ResultsView';
import { AnalysisResult } from '../services/geminiService';
import { useAuth } from '../contexts/AuthContext';
import { reportsService } from '../services/supabaseClient';
import { generateTransformation, checkTransformationCredits } from '../services/transformationService';
import { TransformationView } from '../components/TransformationView';

export function ResultsPage() {
  const location = useLocation() as any;
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // CRITICAL: Always prioritize real API data from navigation state
  const results: AnalysisResult | undefined = location.state?.results;
  const originalImageFile: File | undefined = location.state?.originalImage;
  
  // Debug logging to verify data flow
  useEffect(() => {
    console.log('[ResultsPage] Received results:', {
      hasResults: !!results,
      resultsType: results ? 'real-api-data' : 'no-data',
      absScore: results?.abs,
      source: 'location.state.results'
    });
  }, [results]);
  
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Transformation state
  const [showTransformation, setShowTransformation] = useState(false);
  const [transformationData, setTransformationData] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [creditsRemaining, setCreditsRemaining] = useState<number | null>(null);

  useEffect(() => {
    // Auto-save results to database if user is logged in
    if (user && results && !saved && !saving) {
      saveResults();
    }
  }, [user, results, saved, saving]);
  
  // Check credits on mount
  useEffect(() => {
    if (user) {
      checkTransformationCredits().then(({ creditsRemaining }) => {
        setCreditsRemaining(creditsRemaining);
      });
    }
  }, [user]);

  const saveResults = async () => {
    if (!user || !results || saved || saving) return;
    
    setSaving(true);
    try {
      // Extract scores from results
      const overallScore = results.abs || 0;
      const attractivenessScore = results.sexualAppeal || 0;
      const facialHarmony = results.shortTerm || 0;
      const skinQuality = results.longTerm || 0;
      const percentile = results.percentile;

      await reportsService.saveReport(user.id, {
        overall_score: overallScore,
        percentile,
        attractiveness_score: attractivenessScore,
        facial_harmony: facialHarmony,
        skin_quality: skinQuality,
        analysis_data: results,
      });
      
      setSaved(true);
    } catch (error) {
      console.error('Failed to save report:', error);
    } finally {
      setSaving(false);
    }
  };
  
  const handleGenerateTransformation = async () => {
    if (!results || !originalImageFile) {
      alert('Missing required data. Please re-upload your image.');
      return;
    }
    
    setIsGenerating(true);
    
    try {
      const result = await generateTransformation(
        originalImageFile,
        results
      );
      
      if (result.success) {
        setTransformationData(result);
        setShowTransformation(true);
        setCreditsRemaining(result.creditsRemaining);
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
        <button onClick={() => navigate('/upload')} className="px-4 py-2 bg-primary-600 text-white rounded-xl font-semibold shadow-soft-md hover:bg-primary-700">Go to Upload</button>
      </div>
    );
  }

  return (
    <div>
      {user && saved && (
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
      
      {!showTransformation && originalImageFile && (
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-2xl p-6 mb-6">
            <h3 className="text-xl font-bold mb-2">✨ See Your Transformation</h3>
            <p className="text-gray-700 mb-4">
              Generate a photorealistic preview showing how you'd look after implementing these improvements!
            </p>
            
            <button
              onClick={handleGenerateTransformation}
              disabled={isGenerating || creditsRemaining === 0}
              className="px-8 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <>🔄 Generating Transformation... (10-20 seconds)</>
              ) : creditsRemaining === 0 ? (
                <>🔒 Daily Limit Reached - Upgrade to Premium</>
              ) : (
                <>✨ Visualize Your Potential ({creditsRemaining} credits left today)</>
              )}
            </button>
            
            {creditsRemaining !== null && creditsRemaining < 2 && creditsRemaining > 0 && (
              <p className="mt-3 text-sm text-orange-600">
                ⚠️ Limited credits remaining. Upgrade to Premium for 50/day!
              </p>
            )}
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
      
      {!showTransformation && <ResultsView results={results} onReset={() => navigate('/upload')} />}
    </div>
  );
}

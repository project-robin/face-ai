import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ResultsView } from '../components/ResultsView';
import { AnalysisResult } from '../services/geminiService';
import { useAuth } from '../contexts/AuthContext';
import { reportsService } from '../services/supabaseClient';

export function ResultsPage() {
  const location = useLocation() as any;
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // CRITICAL: Always prioritize real API data from navigation state
  const results: AnalysisResult | undefined = location.state?.results;
  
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

  useEffect(() => {
    // Auto-save results to database if user is logged in
    if (user && results && !saved && !saving) {
      saveResults();
    }
  }, [user, results, saved, saving]);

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
      <ResultsView results={results} onReset={() => navigate('/upload')} />
    </div>
  );
}

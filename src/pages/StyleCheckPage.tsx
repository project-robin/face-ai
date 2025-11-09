/**
 * Style Check Page
 * Phase 2: Outfit Feedback Feature
 * 
 * Allows users to upload outfit photos and receive AI-powered feedback
 * with style guide citations and personalized recommendations.
 */

import { useState } from 'react';
import { analyzeOutfit, rateOutfitFeedback, getUserOutfitHistory } from '../services/styleGuideService';
import type { OutfitFeedbackResponse, OutfitFeedbackRecord } from '../types/styleGuide';
import { Sparkles, History, TrendingUp, ChevronDown, ChevronUp } from 'lucide-react';

type RequestType = 'outfit' | 'hairstyle' | 'grooming' | 'overall';

export function StyleCheckPage() {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [requestType, setRequestType] = useState<RequestType>('outfit');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<OutfitFeedbackResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<OutfitFeedbackRecord[]>([]);

  const handleImageSelect = (file: File) => {
    setSelectedImage(file);
    setError(null);
    
    // Create preview URL
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleAnalyze = async () => {
    if (!selectedImage) {
      setError('Please select an image first');
      return;
    }

    setLoading(true);
    setError(null);
    setFeedback(null);

    try {
      console.log('[STYLE-CHECK] Starting analysis:', { requestType });
      const result = await analyzeOutfit(selectedImage, requestType);
      setFeedback(result);
      console.log('[STYLE-CHECK] Analysis complete');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to analyze outfit';
      setError(errorMessage);
      console.error('[STYLE-CHECK] Analysis failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRating = async (rating: number) => {
    if (!feedback) return;

    try {
      // For now, we'll just log the rating
      // We need the feedback ID from the database to save the rating
      console.log('[STYLE-CHECK] User rating:', rating);
      alert(`Thank you for rating! Rating: ${rating}/5`);
      
      // TODO: Once we save feedback to database, implement this:
      // await rateOutfitFeedback(feedbackId, rating);
    } catch (err) {
      console.error('[STYLE-CHECK] Rating failed:', err);
    }
  };

  const loadHistory = async () => {
    try {
      const records = await getUserOutfitHistory(10);
      setHistory(records);
      setShowHistory(true);
    } catch (err) {
      console.error('[STYLE-CHECK] Failed to load history:', err);
    }
  };

  const requestTypes: Array<{ value: RequestType; label: string; description: string }> = [
    { value: 'outfit', label: 'Full Outfit', description: 'Complete style analysis' },
    { value: 'hairstyle', label: 'Hairstyle', description: 'Hair-specific feedback' },
    { value: 'grooming', label: 'Grooming', description: 'Grooming advice' },
    { value: 'overall', label: 'Overall Style', description: 'Comprehensive check' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-black text-white rounded-full mb-4">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm font-medium">Style Check</span>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-3">
            AI-Powered Style Feedback
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Upload a photo of your outfit and get personalized feedback grounded in professional style guides
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Left Column: Upload & Settings */}
          <div className="space-y-6">
            {/* Image Upload Card */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <span>📸</span> Upload Your Photo
              </h2>

              {/* Inline upload component since ImageUpload has different interface */}
              <div
                className="relative border-2 border-dashed rounded-lg transition-all duration-300 cursor-pointer border-neutral-300 bg-white hover:border-neutral-400 hover:bg-neutral-50"
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.accept = 'image/*';
                  input.onchange = (e) => {
                    const file = (e.target as HTMLInputElement).files?.[0];
                    if (file) handleImageSelect(file);
                  };
                  input.click();
                }}
              >
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageSelect(file);
                  }}
                />

                <div className="p-12 text-center">
                  {previewUrl ? (
                    <div className="space-y-5">
                      <div className="w-64 h-64 mx-auto rounded-lg overflow-hidden border border-neutral-200 shadow-sm bg-white">
                        <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                      </div>
                      <p className="text-sm font-normal text-black">Photo ready for analysis</p>
                      <p className="text-xs text-neutral-500">Click to change image</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex justify-center">
                        <div className="w-16 h-16 bg-neutral-100 rounded-lg flex items-center justify-center">
                          <span className="text-2xl">📸</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <p className="text-base font-normal text-black">
                          Drop your photo here or click to browse
                        </p>
                        <p className="text-sm text-neutral-500 font-normal">
                          Supports JPG, PNG, WEBP • Max 10MB
                        </p>
                        <p className="text-xs text-neutral-400">
                          Min 300x300px recommended
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Request Type Selection */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Analysis Type</h2>
              <div className="grid grid-cols-2 gap-3">
                {requestTypes.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setRequestType(type.value)}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      requestType === type.value
                        ? 'border-black bg-black text-white'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-medium">{type.label}</div>
                    <div className={`text-sm mt-1 ${
                      requestType === type.value ? 'text-gray-200' : 'text-gray-500'
                    }`}>
                      {type.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Analyze Button */}
            <button
              onClick={handleAnalyze}
              disabled={!selectedImage || loading}
              className="w-full py-4 bg-black text-white rounded-lg font-semibold text-lg hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Get Style Feedback</span>
                </>
              )}
            </button>

            {/* History Toggle */}
            <button
              onClick={loadHistory}
              className="w-full py-3 border-2 border-gray-200 rounded-lg font-medium hover:border-gray-300 transition-colors flex items-center justify-center gap-2"
            >
              <History className="w-4 h-4" />
              <span>View Past Feedback</span>
            </button>
          </div>

          {/* Right Column: Results */}
          <div className="space-y-6">
            {error && (
              <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
                <p className="text-red-800 font-medium">❌ {error}</p>
              </div>
            )}

            {feedback && (
              <div className="bg-white rounded-2xl shadow-lg p-6 space-y-6">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <TrendingUp className="w-6 h-6" />
                  Your Style Feedback
                </h2>

                {/* Overall Assessment */}
                {typeof feedback.recommendations !== 'string' && 
                 'overall_assessment' in feedback.recommendations && (
                  <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-900 mb-2">Overall Assessment</h3>
                    <p className="text-gray-700">{feedback.recommendations.overall_assessment}</p>
                  </div>
                )}

                {/* What Works */}
                {typeof feedback.recommendations !== 'string' && 
                 'what_works' in feedback.recommendations && 
                 feedback.recommendations.what_works?.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-green-900 mb-2">✅ What Works Well</h3>
                    <ul className="space-y-2">
                      {feedback.recommendations.what_works.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-green-600 mt-1">•</span>
                          <span className="text-gray-700">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Improvements */}
                {typeof feedback.recommendations !== 'string' && 
                 'improvements' in feedback.recommendations && 
                 feedback.recommendations.improvements?.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-orange-900 mb-3">💡 Improvements</h3>
                    <div className="space-y-4">
                      {feedback.recommendations.improvements.map((improvement, idx) => (
                        <div key={idx} className="bg-gray-50 rounded-lg p-4 border-l-4 border-orange-400">
                          <div className="flex items-start justify-between mb-2">
                            <span className="text-xs font-medium text-orange-700 uppercase tracking-wide">
                              {improvement.category}
                            </span>
                            <span className={`text-xs px-2 py-1 rounded ${
                              improvement.priority === 'high' ? 'bg-red-100 text-red-800' :
                              improvement.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {improvement.priority}
                            </span>
                          </div>
                          <p className="font-medium text-gray-900 mb-1">{improvement.suggestion}</p>
                          <p className="text-sm text-gray-600 mb-2">{improvement.reason}</p>
                          {improvement.citation && (
                            <div className="text-xs text-gray-500 italic">
                              📚 {improvement.citation.source}: "{improvement.citation.principle}"
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Wins */}
                {typeof feedback.recommendations !== 'string' && 
                 'quick_wins' in feedback.recommendations && 
                 feedback.recommendations.quick_wins?.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-blue-900 mb-2">⚡ Quick Wins</h3>
                    <ul className="space-y-1">
                      {feedback.recommendations.quick_wins.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-blue-600">•</span>
                          <span className="text-gray-700 text-sm">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Rating Widget */}
                <div className="border-t pt-4">
                  <h4 className="font-medium text-gray-900 mb-3">Rate this feedback:</h4>
                  <div className="flex gap-2 justify-center">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        onClick={() => handleRating(rating)}
                        className="text-3xl hover:scale-110 transition-transform"
                      >
                        ⭐
                      </button>
                    ))}
                  </div>
                </div>

                {/* Citations */}
                {feedback.citations && feedback.citations.length > 0 && (
                  <div className="border-t pt-4">
                    <h4 className="font-medium text-gray-900 mb-2">📚 References</h4>
                    <div className="space-y-2">
                      {feedback.citations.map((citation, idx) => (
                        <div key={idx} className="text-sm text-gray-600 italic">
                          • {citation.source}: {citation.principle}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Metadata */}
                <div className="text-xs text-gray-400 border-t pt-3">
                  Model: {feedback.metadata.model} | Time: {feedback.metadata.queryTime}ms
                </div>
              </div>
            )}

            {/* Empty State */}
            {!feedback && !error && !loading && (
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                <div className="text-6xl mb-4">👔</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Ready for Style Feedback
                </h3>
                <p className="text-gray-600">
                  Upload your photo and select an analysis type to get started
                </p>
              </div>
            )}
          </div>
        </div>

        {/* History Section */}
        {showHistory && (
          <div className="mt-8 bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Past Feedback</h2>
              <button
                onClick={() => setShowHistory(false)}
                className="text-gray-600 hover:text-gray-900"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
            </div>
            {history.length === 0 ? (
              <p className="text-gray-600 text-center py-8">No past feedback yet</p>
            ) : (
              <div className="space-y-4">
                {history.map((record) => (
                  <div key={record.id} className="border rounded-lg p-4 hover:border-gray-300 transition-colors">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-xs text-gray-500">
                          {new Date(record.created_at).toLocaleDateString()}
                        </span>
                        <p className="font-medium">{record.request_type}</p>
                        {record.user_rating && (
                          <div className="flex gap-1 mt-1">
                            {Array.from({ length: record.user_rating }).map((_, i) => (
                              <span key={i}>⭐</span>
                            ))}
                          </div>
                        )}
                      </div>
                      <button className="text-sm text-blue-600 hover:text-blue-800">
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

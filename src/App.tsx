import { useState } from 'react';
import { ImageUpload } from './components/ImageUpload';
import { ResultsView } from './components/ResultsView';
import { analyzeImage, checkImageQuality, AnalysisResult } from './services/geminiService';
import { Brain, Loader2 } from 'lucide-react';

type AppState = 'upload' | 'analyzing' | 'results';

function App() {
  const [state, setState] = useState<AppState>('upload');
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleImageReady = (file: File) => {
    setSelectedFile(file);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setState('analyzing');
    setError(null);

    try {
      const qualityCheck = await checkImageQuality(selectedFile);
      if (!qualityCheck.valid) {
        setError(qualityCheck.reason || 'Image quality check failed. Please try another photo.');
        setState('upload');
        return;
      }

      const analysisResults = await analyzeImage(selectedFile);
      setResults(analysisResults);
      setState('results');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed. Please try again.');
      setState('upload');
    }
  };

  const handleReset = () => {
    setState('upload');
    setResults(null);
    setError(null);
    setSelectedFile(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        {state === 'upload' && (
          <div className="space-y-8">
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-5 rounded-2xl shadow-xl">
                  <Brain className="w-14 h-14 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-5xl font-bold text-gray-900 mb-3">
                  FACE│SCIENT v2
                </h1>
                <p className="text-gray-600 text-xl font-medium">
                  Objective facial aesthetic analysis across 15 metrics
                </p>
                <p className="text-gray-500 text-sm mt-2 max-w-2xl mx-auto">
                  ABS 50 = average. Real population data—no sugar-coating. Scientific precision powered by AI.
                </p>
              </div>
            </div>

            <ImageUpload
              onImageReady={handleImageReady}
              onAnalyze={handleAnalyze}
              analyzing={state === 'analyzing'}
            />

            {error && (
              <div className="max-w-2xl mx-auto bg-red-50 border border-red-200 rounded-xl p-4 shadow-md">
                <p className="text-red-900 font-semibold mb-1">Analysis Error</p>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}
          </div>
        )}

        {state === 'analyzing' && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
            <div className="bg-white p-8 rounded-2xl shadow-2xl border border-gray-200">
              <Loader2 className="w-20 h-20 text-blue-600 animate-spin" />
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-bold text-gray-900">
                Analyzing facial metrics...
              </h2>
              <p className="text-gray-600 text-lg">
                Processing 15+ aesthetic measurements with scientific precision
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse delay-75"></div>
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse delay-150"></div>
              </div>
            </div>
          </div>
        )}

        {state === 'results' && results && (
          <ResultsView results={results} onReset={handleReset} />
        )}
      </div>

      <footer className="mt-16 py-8 border-t border-gray-200 bg-white">
        <div className="container mx-auto px-4 text-center text-sm text-gray-600">
          <p className="font-medium">
            FACE│SCIENT v2 • Powered by Gemini 2.5 Flash • Scientific aesthetic analysis
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;

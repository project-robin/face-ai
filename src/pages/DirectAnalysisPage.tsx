import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ImageUpload } from '../components/ImageUpload';
import { Info } from 'lucide-react';

export function DirectAnalysisPage() {
  const [file, setFile] = useState<File | null>(null);
  const [consentProcessing, setConsentProcessing] = useState(false);
  const [consentAdult, setConsentAdult] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleAnalyze = () => {
    if (!file) {
      setError('Please upload a photo first.');
      return;
    }
    if (!consentProcessing || !consentAdult) {
      setError('Please confirm both consent checkboxes to continue.');
      return;
    }
    setError(null);
    navigate('/analyzing', { state: { file } });
  };

  return (
    <div className="min-h-screen bg-white">
      <section className="px-6 py-16">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <div className="space-y-2">
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-normal text-black tracking-tight">Facial Aesthetic Analysis</h1>
              <p className="text-base text-neutral-600">Objective analysis across 15 key metrics</p>
            </div>
            <Link to="#" className="px-4 py-2 bg-neutral-100 text-black border border-gray-300 rounded-sm hover:bg-neutral-200 transition-colors text-sm">Test Page</Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Upload Card */}
            <div className="bg-white border border-gray-300 rounded-lg p-6">
              <div className="mb-4">
                <p className="text-sm font-normal text-black flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-5 h-5 border border-gray-300 rounded-sm text-xs">📷</span>
                  Upload Photo
                </p>
                <p className="text-xs text-neutral-600">Front-facing, neutral expression, head-to-neck visible</p>
              </div>
              <ImageUpload onImageReady={setFile} onAnalyze={handleAnalyze} analyzing={false} />

              <div className="mt-8">
                <p className="text-sm font-normal text-black mb-2">Photo Tips</p>
                <ul className="text-sm text-neutral-600 space-y-2">
                  <li>Front-facing, neutral expression</li>
                  <li>Even lighting, no harsh shadows</li>
                  <li>No glasses or heavy occlusions</li>
                  <li>Head to neck fully visible</li>
                </ul>
              </div>
            </div>

            {/* Consent & Analysis */}
            <div className="bg-white border border-gray-300 rounded-lg p-6">
              <div className="mb-4">
                <p className="text-sm font-normal text-black">Consent & Analysis</p>
                <p className="text-xs text-neutral-600">Please review and confirm the requirements below</p>
              </div>

              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-700">{error}</div>
              )}

              <div className="space-y-4">
                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 accent-black"
                    checked={consentProcessing}
                    onChange={(e) => setConsentProcessing(e.target.checked)}
                  />
                  <span className="text-sm text-black">I consent to facial analysis processing</span>
                </label>

                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 accent-black"
                    checked={consentAdult}
                    onChange={(e) => setConsentAdult(e.target.checked)}
                  />
                  <span className="text-sm text-black">I confirm this is a photo of an adult (18+)</span>
                </label>

                <div className="flex items-start gap-3 bg-neutral-100 border border-gray-300 rounded-md p-4">
                  <Info className="w-4 h-4 text-neutral-700 mt-0.5" />
                  <p className="text-sm text-neutral-700">Images are processed securely and deleted after analysis. No personal data is stored.</p>
                </div>

                <button
                  onClick={handleAnalyze}
                  className="w-full mt-4 bg-black text-white rounded-sm py-3 text-sm hover:bg-neutral-900 transition-colors disabled:opacity-50"
                  disabled={!file}
                >
                  Start Analysis
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
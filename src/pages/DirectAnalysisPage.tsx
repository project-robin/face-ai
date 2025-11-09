import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ImageUpload } from '../components/ImageUpload';
import { Info, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getApiUrl } from '../config/api';

export function DirectAnalysisPage() {
  const [file, setFile] = useState<File | null>(null);
  const [consentProcessing, setConsentProcessing] = useState(false);
  const [consentAdult, setConsentAdult] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaStatus, setQuotaStatus] = useState<any>(null);
  const [quotaLoading, setQuotaLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation() as any;
  const { user, session } = useAuth();

  // Surface any error passed back from analyzing
  const inboundError = location.state?.error as string | undefined;

  useEffect(() => {
    if (inboundError && error !== inboundError) {
      setError(inboundError);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [inboundError, error, navigate, location.pathname]);

  useEffect(() => {
    const checkQuota = async () => {
      if (!user || !session) return;
      try {
        const token = session.access_token;
        const response = await fetch(getApiUrl('/api/utils?action=quota-status'), {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          setQuotaStatus(data);
        }
      } catch (err) {
        console.error('Failed to check quota:', err);
      } finally {
        setQuotaLoading(false);
      }
    };
    checkQuota();
  }, [user, session]);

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
    <div className="min-h-screen bg-liquid">
      <section className="px-6 py-16 relative z-10">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-12">
            <div className="space-y-2">
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-normal text-black tracking-tight leading-tight">Facial Aesthetic Analysis</h1>
              <p className="text-base text-neutral-600 leading-relaxed">Objective analysis across 15 key metrics</p>
            </div>
          </div>

          {/* Main Grid - Fluid responsive behavior */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
            {/* Upload Card - Glass */}
            <div className="glass-card p-8">
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 bg-sage-50 rounded-sm">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </span>
                  <p className="text-base font-normal text-black">Upload Photo</p>
                </div>
                <p className="text-sm text-neutral-600">Front-facing, neutral expression, head-to-neck visible</p>
              </div>
              
              <ImageUpload onImageReady={setFile} onAnalyze={handleAnalyze} analyzing={false} />

              {/* Photo Tips - Glass Sage */}
              <div className="mt-8 glass-card-sage p-6">
                <p className="text-sm font-normal text-black mb-4">Photo Tips</p>
                <ul className="text-sm text-neutral-700 space-y-3">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-sage-100 mt-1.5 flex-shrink-0"></span>
                    <span>Front-facing, neutral expression</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-sage-100 mt-1.5 flex-shrink-0"></span>
                    <span>Even lighting, no harsh shadows</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-sage-100 mt-1.5 flex-shrink-0"></span>
                    <span>No glasses or heavy occlusions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-sage-100 mt-1.5 flex-shrink-0"></span>
                    <span>Head to neck fully visible</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Consent Card - Glass */}
            <div className="glass-card p-8">
              <div className="mb-6">
                <p className="text-base font-normal text-black mb-2">Consent & Analysis</p>
                <p className="text-sm text-neutral-600">Please review and confirm the requirements below</p>
              </div>

              {quotaStatus?.quotaExceeded && (
                <div className="mb-6 bg-red-50 rounded-md p-4 flex items-start gap-3 border border-red-200">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-900">Analysis Limit Reached</p>
                    <p className="text-sm text-red-700 mt-1">Each account can keep two active analyses while we tune the experience. Please archive an existing report to start another.</p>
                  </div>
                </div>
              )}

              {quotaStatus && !quotaStatus.quotaExceeded && quotaStatus.remaining <= 2 && (
                <div className="mb-6 bg-yellow-50 rounded-md p-4 flex items-start gap-3 border border-yellow-200">
                  <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-yellow-900">Limited Analyses Remaining</p>
                    <p className="text-sm text-yellow-700 mt-1">You have {quotaStatus.remaining} of {quotaStatus.limit} analyses available. We’ll expand limits once internal testing wraps up.</p>
                  </div>
                </div>
              )}

              {error && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mb-6 bg-error-50 border border-error-200 rounded-2xl p-6 shadow-luxury"
                >
                  <p className="text-error-900 font-semibold mb-3 text-lg">Analysis Error</p>
                  <div className="text-sm text-error-700 leading-relaxed whitespace-pre-line">
                    {error}
                  </div>
                  <button
                    onClick={() => setError(null)}
                    className="mt-4 text-sm text-error-600 hover:text-error-800 font-normal underline"
                  >
                    Dismiss
                  </button>
                </motion.div>
              )}

              <div className="space-y-5">
                {/* Checkboxes in glass containers */}
                <label className="flex items-start gap-3 p-4 glass-card-sage cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1 accent-black w-4 h-4 flex-shrink-0"
                    checked={consentProcessing}
                    onChange={(e) => setConsentProcessing(e.target.checked)}
                  />
                  <span className="text-sm text-black leading-relaxed">I consent to facial analysis processing</span>
                </label>

                <label className="flex items-start gap-3 p-4 glass-card-sage cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1 accent-black w-4 h-4 flex-shrink-0"
                    checked={consentAdult}
                    onChange={(e) => setConsentAdult(e.target.checked)}
                  />
                  <span className="text-sm text-black leading-relaxed">I confirm this is a photo of an adult (18+)</span>
                </label>

                {/* Info box - Glass */}
                <div className="flex items-start gap-3 glass-card-sage p-4">
                  <Info className="w-5 h-5 text-neutral-700 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-neutral-700 leading-relaxed">Images are processed securely and deleted after analysis. No personal data is stored.</p>
                </div>

                {/* CTA Button */}
                <button
                  onClick={handleAnalyze}
                  className="w-full mt-6 btn-glass py-4 text-base disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!file || quotaStatus?.quotaExceeded || quotaLoading}
                  title={quotaStatus?.quotaExceeded ? 'Analysis limit reached' : ''}
                >
                  {quotaLoading ? 'Checking quota...' : 'Start Analysis'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
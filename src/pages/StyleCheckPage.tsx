import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Palette,
  RotateCcw,
  Scan,
  Shirt,
  Sparkles,
  Upload,
  XCircle
} from 'lucide-react';
import { getStyleRecommendation } from '../services/geminiService';
import { useAuth } from '../contexts/AuthContext';
import { StyleCheckReport } from '../components/StyleCheck/StyleCheckReport';
import type {
  AnalysisResult as StyleCheckAnalysisResult,
  Recommendation as StyleCheckRecommendation,
} from '../components/StyleCheck/StyleCheckReport';
import { StyleCheckPreview } from '../components/StyleCheck/StyleCheckPreview';

type GeminiRecommendation = Partial<Omit<StyleCheckRecommendation, 'suggestion'>> & Pick<StyleCheckRecommendation, 'suggestion'>;

interface GeminiRecommendationsPayload {
  overall_assessment: string;
  improvements: GeminiRecommendation[];
  positive_elements?: string[];
}

interface GeminiResponse {
  recommendations?: GeminiRecommendationsPayload;
  citations?: StyleCheckAnalysisResult['citations'];
  metadata?: {
    confidence?: number;
  };
}

const ANALYZING_STEPS = [
  { label: 'Analyzing', icon: Scan },
  { label: 'Color Matching', icon: Palette },
  { label: 'Fit Assessment', icon: Shirt },
  { label: 'Generating', icon: Sparkles },
] as const;

const ANALYZING_STATUS_MESSAGES = [
  'Analyzing color harmony...',
  'Assessing fit and proportion...',
  'Checking style cohesion...',
  'Generating recommendations...',
] as const;

export function StyleCheckPage() {
  const [uploadState, setUploadState] = useState<'idle' | 'analyzing' | 'results' | 'error'>('idle');
  const [analysisResult, setAnalysisResult] = useState<StyleCheckAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorType, setErrorType] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [confidenceScore, setConfidenceScore] = useState<number>(7);
  const { profile } = useAuth();

  const profileName = useMemo(() => {
    if (!profile) return null;
    return profile.full_name || profile.name || profile.display_name || profile.email || null;
  }, [profile]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleFileDrop = (file: File) => {
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleFileUpload = async (file: File) => {
    // Pre-validate image
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (JPG, PNG, WebP)');
      setErrorType('format');
      setUploadState('error');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be smaller than 10MB');
      setErrorType('size');
      setUploadState('error');
      return;
    }

    setUploadState('analyzing');
    setError(null);
    setErrorType(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    try {
      const rawResult = await getStyleRecommendation(file, 'outfit', profile);
      const result = rawResult as GeminiResponse;

      if (!result || !result.recommendations) {
        throw new Error('Invalid response from analysis service. Please try again.');
      }

      const { recommendations, citations } = result;
      const improvements = recommendations.improvements || [];

      const mappedConfidence =
        typeof result.metadata?.confidence === 'number'
          ? Math.min(Math.max(result.metadata.confidence, 0), 10)
          : null;

      const mappedResult: StyleCheckAnalysisResult = {
        verdict: recommendations.overall_assessment,
        summary: 'Your outfit has been analyzed using evidence-based style principles.',
        recommendations: improvements.map((item) => ({
          current: item.current ?? 'Current style',
          suggestion: item.suggestion,
          reason: item.reason ?? 'Based on style analysis',
          category: (item.category ?? 'general').toLowerCase(),
          priority: item.priority ?? 'medium',
          citation:
            item.citation ?? {
              source: 'Style Analysis',
              category: 'general',
              excerpt: '',
              relevanceScore: 0,
            },
          citationValidated: item.citationValidated ?? false,
        })),
        citations: citations ?? [],
        verdictColor: getVerdictColor(recommendations.overall_assessment),
        confidence: mappedConfidence,
        positiveElements: recommendations.positive_elements ?? [],
      };

      setAnalysisResult(mappedResult);
      setConfidenceScore(mappedResult.confidence ?? 7);
      setUploadState('results');
    } catch (err: unknown) {
      console.error('[StyleCheckPage] Analysis failed:', err);

      const message = err instanceof Error ? err.message : String(err);

      // Determine error type
      if (message.includes('Invalid response')) {
        setError('The analysis service returned an unexpected response. Please try again.');
        setErrorType('service');
      } else if (message.includes('quota') || message.includes('429')) {
        setError('Service temporarily at capacity. Please try again in a moment.');
        setErrorType('quota');
      } else if (message.includes('Authentication')) {
        setError('Your session has expired. Please sign in again.');
        setErrorType('auth');
      } else if (message.includes('network') || message.includes('fetch')) {
        setError('Network error. Please check your connection and try again.');
        setErrorType('network');
      } else {
        setError('An unknown error occurred during analysis. Please try again.');
        setErrorType('unknown');
      }
      setUploadState('error');
    }
  };

  const getVerdictColor = (verdict: string) => {
    const lowerVerdict = verdict.toLowerCase();
    if (lowerVerdict.includes('great') || lowerVerdict.includes('on point') ||
        lowerVerdict.includes('polished') || lowerVerdict.includes('excellent') ||
        lowerVerdict.includes('coordinated')) {
      return 'success';
    }
    if (lowerVerdict.includes('tweak') || lowerVerdict.includes('solid') ||
        lowerVerdict.includes('good') || lowerVerdict.includes('mismatches')) {
      return 'warning';
    }
    return 'error';
  };

  const handleReset = () => {
    setUploadState('idle');
    setAnalysisResult(null);
    setImagePreview(null);
    setError(null);
    setErrorType(null);
  };

  const renderState = () => {
    switch (uploadState) {
      case 'analyzing':
        return <AnalyzingView imagePreview={imagePreview} confidenceScore={confidenceScore} />;
      case 'results':
        if (!analysisResult) {
          return null;
        }
        return (
          <StyleCheckReport
            imageUrl={imagePreview}
            analysisResult={analysisResult}
            onReset={handleReset}
            profileName={profileName}
          />
        );
      case 'error':
        return <ErrorView error={error} errorType={errorType} onReset={handleReset} />;
      default:
        return <IdleView onFileChange={handleFileChange} onFileDrop={handleFileDrop} />;
    }
  };

  return (
    <div className="min-h-screen bg-liquid">
      {uploadState === 'results' ? (
        renderState()
      ) : (
        <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-12">
          <header className="mb-10 text-center md:mb-12 md:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-black/5 bg-white/70 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.3em] text-neutral-500 md:text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Style Check
            </div>
            <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div className="space-y-3">
                <h1 className="text-[1.9rem] font-light leading-tight tracking-tight text-neutral-900 md:text-[2.75rem]">
                  Elevate your outfit with your AI stylist
                </h1>
                <p className="max-w-2xl text-sm text-neutral-600 md:text-base">
                  Upload a look and we’ll celebrate what’s working, then share friendly, evidence-backed upgrades tailored to you.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 text-[11px] text-neutral-500 md:gap-3 md:text-xs">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Avg. 3s analysis
                </span>
                <span className="hidden md:inline">•</span>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1">
                  Private & encrypted
                </span>
              </div>
            </div>
          </header>

          <div key={uploadState}>{renderState()}</div>

          <div className="mt-16 text-center text-xs text-neutral-500">
            Trusted by 10K+ users • Evidence-based styling principles
          </div>
        </div>
      )}
    </div>
  );
}

// --- Sub-components for each state ---

const IdleView = ({ onFileChange, onFileDrop }: { onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void; onFileDrop: (file: File) => void }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileDrop(file);
    }
  };

  return (
    <div className="grid gap-6 md:gap-8 lg:grid-cols-[minmax(0,1.05fr)_1fr]">
      <div className="order-1 lg:order-2">
        <input
          type="file"
          accept="image/*"
          capture="user"
          className="sr-only"
          id="style-upload-camera"
          onChange={onFileChange}
        />
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          id="style-upload-gallery"
          onChange={onFileChange}
        />
        <div
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={`flex h-full flex-col justify-between rounded-3xl border border-dashed border-black/10 bg-white/85 p-6 text-center transition-all duration-300 sm:p-7 md:p-8 ${
            isDragging ? 'border-black/20 bg-white shadow-lg' : 'hover:border-black/20 hover:shadow-lg'
          }`}
        >
          <div className="flex-1">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-black/5 text-neutral-700 sm:h-16 sm:w-16">
              <Upload className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <h3 className="mt-5 text-xl font-medium text-neutral-900 sm:text-2xl">Drop your outfit photo</h3>
            <p className="mt-2 text-sm text-neutral-600">
              JPG, PNG, or WebP up to 10MB. Your upload stays in our secure workspace.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-2.5 text-sm text-neutral-600 sm:mt-10">
            <label
              htmlFor="style-upload-gallery"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-black/10 bg-white px-4 py-3 font-medium text-neutral-700 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <Upload className="h-4 w-4" />
              Choose from device
            </label>
            <label
              htmlFor="style-upload-camera"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-4 py-3 font-medium text-white transition hover:-translate-y-0.5 hover:bg-neutral-800 hover:shadow-md"
            >
              <Camera className="h-4 w-4" />
              Capture photo
            </label>
          </div>
        </div>
      </div>

      <div className="order-2 space-y-5 sm:space-y-6 lg:order-1">
        <div className="glass-card rounded-3xl p-6 text-left sm:p-7 md:p-8">
          <div className="flex items-center gap-3 text-neutral-500">
            <div className="rounded-full bg-white/80 p-2">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-neutral-400 sm:text-sm sm:tracking-[0.35em]">
              Step 1 · Upload your current outfit
            </p>
          </div>
          <h2 className="mt-4 text-2xl font-light leading-tight text-neutral-900 sm:mt-5 sm:text-[1.75rem] md:text-3xl">
            Share a clear look so we can spotlight your style.
          </h2>
          <p className="mt-3 text-sm text-neutral-600 md:text-[0.95rem]">
            We analyze silhouette, garment pairings, palettes, and finishing touches to keep you aligned with our signature aesthetic.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="glass-card rounded-3xl p-6 sm:p-7 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-400">Step checklist</p>
            <ul className="mt-5 space-y-3 text-sm text-neutral-600">
              {[
                'Full body or 3/4 framing keeps proportions accurate',
                'Use soft, even light for true-to-tone colors',
                'Include footwear and accessories for precise styling',
              ].map((tip, index) => (
                <li key={index} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="glass-card rounded-3xl p-6 sm:p-7 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-400">For best results</p>
            <ul className="mt-5 space-y-3 text-sm text-neutral-600">
              {[
                'Aim for a neutral background without distractions',
                'Stand naturally so the model reads your posture',
                'Avoid heavy filters to keep fabric texture accurate',
              ].map((tip, index) => (
                <li key={index} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

const AnalyzingView = ({ imagePreview, confidenceScore }: { imagePreview: string | null; confidenceScore: number }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Initializing analysis...');

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep(prev => {
        const next = (prev + 1) % ANALYZING_STEPS.length;
        setStatusMessage(ANALYZING_STATUS_MESSAGES[next]);
        return next;
      });
    }, 1500); // Change step every 1.5 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_1fr]">
      <div className="space-y-6">
        <StyleCheckPreview imageUrl={imagePreview} alt="Uploaded outfit" />
        <div className="glass-card rounded-3xl p-8 text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-400">What the model is doing</p>
          <ul className="mt-6 space-y-4 text-sm text-neutral-600">
            {[
              'Confirming proportions and garment alignment',
              'Cross-checking color relationships against your palette',
              'Evaluating texture balance and accessory cohesion'
            ].map((item, index) => (
              <li key={index} className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-4 w-4 text-neutral-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-black/5">
            <Sparkles className="h-6 w-6 text-neutral-700" />
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-800">Analyzing your look</p>
            <p className="text-xs text-neutral-500">Confidence target · {confidenceScore}/10</p>
          </div>
        </div>

        <div className="mt-8 space-y-6">
          {ANALYZING_STEPS.map((step, index) => (
            <div key={step.label} className="flex items-center gap-4">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm transition ${
                  index < currentStep
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                    : index === currentStep
                    ? 'border-black/20 bg-white text-neutral-800'
                    : 'border-black/5 bg-white/70 text-neutral-400'
                }`}
              >
                <step.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-800">{step.label}</p>
                {index === currentStep ? (
                  <p className="text-xs text-neutral-500">{statusMessage}</p>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex items-center gap-2 rounded-full border border-black/5 bg-white/80 px-4 py-2 text-xs text-neutral-500">
          <Clock className="h-3.5 w-3.5" />
          Usually takes 3-5 seconds
        </div>
      </div>
    </div>
  );
};

const ErrorView = ({ error, errorType, onReset }: { error: string | null, errorType: string | null, onReset: () => void }) => {
  const getErrorIcon = () => {
    if (errorType === 'format' || errorType === 'size') {
      return <AlertTriangle className="w-12 h-12 text-error-600" />;
    }
    if (errorType === 'network' || errorType === 'quota') {
      return <AlertTriangle className="w-12 h-12 text-warning-600" />;
    }
    return <XCircle className="w-12 h-12 text-error-600" />;
  };

  const getErrorHelp = () => {
    if (errorType === 'format') {
      return (
        <div className="rounded-2xl bg-neutral-50 p-4 text-left">
          <p className="text-sm font-medium text-neutral-700">Supported formats</p>
          <ul className="mt-2 space-y-1 text-xs text-neutral-500">
            <li>JPG, JPEG</li>
            <li>PNG</li>
            <li>WebP</li>
          </ul>
        </div>
      );
    }

    if (errorType === 'size') {
      return (
        <div className="rounded-2xl bg-neutral-50 p-4 text-left">
          <p className="text-sm font-medium text-neutral-700">Image size tips</p>
          <ul className="mt-2 space-y-1 text-xs text-neutral-500">
            <li>Maximum file size: 10MB</li>
            <li>Compress the image before uploading</li>
            <li>Use standard resolution for best results</li>
          </ul>
        </div>
      );
    }

    if (errorType === 'network') {
      return (
        <div className="rounded-2xl bg-neutral-50 p-4 text-left">
          <p className="text-sm font-medium text-neutral-700">Check your connection</p>
          <ul className="mt-2 space-y-1 text-xs text-neutral-500">
            <li>Ensure stable WiFi or cellular coverage</li>
            <li>Retry in a few seconds</li>
          </ul>
        </div>
      );
    }

    if (errorType === 'quota') {
      return (
        <div className="rounded-2xl bg-neutral-50 p-4 text-left">
          <p className="text-sm font-medium text-neutral-700">Service status</p>
          <ul className="mt-2 space-y-1 text-xs text-neutral-500">
            <li>Experiencing high demand</li>
            <li>Retry in a few minutes</li>
          </ul>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="glass-card rounded-3xl p-10 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
        {getErrorIcon()}
      </div>
      <h2 className="mt-6 text-2xl font-medium text-neutral-900">Unable to analyze</h2>
      <p className="mt-3 text-sm text-neutral-600">{error || 'An unexpected error occurred.'}</p>

      <div className="mt-8 space-y-4 text-left">{getErrorHelp()}</div>

      <div className="mt-10 flex flex-col gap-3 md:flex-row md:justify-center">
        <button
          onClick={onReset}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-6 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-neutral-800 hover:shadow-md"
        >
          <RotateCcw className="h-4 w-4" />
          Try again
        </button>
        <button
          onClick={() => (window.location.href = '/contact')}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-black/10 bg-white px-6 py-3 text-sm font-medium text-neutral-700 transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <AlertTriangle className="h-4 w-4" />
          Contact support
        </button>
      </div>
    </div>
  );
};
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Upload,
  FileCheck2,
  Loader,
  AlertTriangle,
  Palette,
  Scaling,
  Sparkles,
  Check,
  History,
  Camera,
  CheckCircle2,
  TrendingUp,
  Lightbulb,
  BookOpen,
  ChevronRight,
  RotateCcw,
  Shirt,
  Scan,
  Clock,
  Bookmark,
  Share,
  XCircle
} from 'lucide-react';
import { getStyleRecommendation } from '../services/geminiService';

export function StyleCheckPage() {
  const [uploadState, setUploadState] = useState<'idle' | 'analyzing' | 'results' | 'error'>('idle');
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorType, setErrorType] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [confidenceScore, setConfidenceScore] = useState<number>(7);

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
      const result = await getStyleRecommendation(file, 'outfit');

      // CRITICAL: Preserve file search functionality
      // Validate the structure of the API response before using it
      if (!result || !result.recommendations) {
        throw new Error('Invalid response from analysis service. Please try again.');
      }

      // Extract citations from the file search feature
      const { recommendations, citations } = result;

      // Map the API response to the structure expected by the ResultsView
      const mappedResult = {
        verdict: recommendations.overall_assessment,
        summary: 'Your outfit has been analyzed using evidence-based style principles.',
        recommendations: recommendations.improvements.map((item: any) => ({
          suggestion: item.suggestion,
          category: item.category || 'general',
          priority: item.priority || 'medium'
        })),
        citations: citations, // Preserve citations from file search
        verdictColor: getVerdictColor(recommendations.overall_assessment),
        // New fields for enhanced UI
        confidence: result.metadata?.confidence || 8,
        positiveElements: recommendations.positive_elements || []
      };

      setAnalysisResult(mappedResult);
      setConfidenceScore(mappedResult.confidence);
      setUploadState('results');
    } catch (err: any) {
      console.error('[StyleCheckPage] Analysis failed:', err);

      // Determine error type
      if (err.message.includes('Invalid response')) {
        setError('The analysis service returned an unexpected response. Please try again.');
        setErrorType('service');
      } else if (err.message.includes('quota') || err.message.includes('429')) {
        setError('Service temporarily at capacity. Please try again in a moment.');
        setErrorType('quota');
      } else if (err.message.includes('Authentication')) {
        setError('Your session has expired. Please sign in again.');
        setErrorType('auth');
      } else if (err.message.includes('network') || err.message.includes('fetch')) {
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

  const getVerdictIcon = (verdict: string, color: string) => {
    const colorMap = {
      success: 'text-6xl mb-4',
      warning: 'text-6xl mb-4',
      error: 'text-6xl mb-4'
    };

    switch (color) {
      case 'success':
        return <CheckCircle2 className={`${colorMap.success} text-success-600`} />;
      case 'warning':
        return <TrendingUp className={`${colorMap.warning} text-warning-600`} />;
      case 'error':
        return <XCircle className={`${colorMap.error} text-error-600`} />;
      default:
        return <Sparkles className={`${colorMap.success} text-neutral-600`} />;
    }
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
        return <AnalyzingView imagePreview={imagePreview} />;
      case 'results':
        return <ResultsView result={analysisResult} imagePreview={imagePreview} onReset={handleReset} confidenceScore={confidenceScore} />;
      case 'error':
        return <ErrorView error={error} errorType={errorType} onReset={handleReset} />;
      default:
        return <IdleView onFileChange={handleFileChange} onFileDrop={handleFileDrop} />;
    }
  };

  return (
    <div className="min-h-screen bg-liquid flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-4xl mx-auto">
        {/* Enhanced Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-normal text-neutral-800 tracking-tight mb-2">
            Style Check
          </h1>
          <p className="text-neutral-600 text-base md:text-lg">
            Get instant, AI-powered feedback on your outfit
          </p>
          <div className="flex items-center justify-center gap-4 mt-4 text-xs text-neutral-500">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Avg. 3s analysis
            </span>
            <span>•</span>
            <span>Evidence-based feedback</span>
          </div>
        </motion.div>

        {/* State Machine */}
        <motion.div
          key={uploadState}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          {renderState()}
        </motion.div>

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center mt-8 text-xs text-neutral-500"
        >
          Trusted by 10K+ users • Data encrypted • Private by design
        </motion.div>
      </div>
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
    <div className="glass-card p-8 md:p-12 text-center">
      {/* Hero Visual */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="w-32 h-32 mx-auto bg-gradient-to-br from-neutral-100 to-neutral-200 rounded-full flex items-center justify-center">
          <Sparkles className="w-16 h-16 text-neutral-400" />
        </div>
      </motion.div>

      {/* Upload Zone */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="relative"
      >
        <input
          type="file"
          accept="image/*"
          capture="user"
          className="sr-only"
          id="style-upload"
          onChange={onFileChange}
        />
        <label
          htmlFor="style-upload"
          className="block cursor-pointer"
        >
          <div
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className={`
              glass-card-sage p-8 border-2 border-dashed border-sage-200
              hover:border-sage-300 transition-all hover:shadow-soft-lg group
              ${isDragging ? 'bg-sage-50 border-sage-400 scale-[1.02]' : ''}
            `}
          >
            <Upload className="w-12 h-12 text-sage-600 mx-auto mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-xl font-medium text-neutral-800 mb-2">
              Upload your outfit
            </h3>
            <p className="text-neutral-600 mb-4">
              Take a photo or choose from gallery
            </p>
            <div className="flex items-center justify-center gap-4 text-sm text-neutral-500">
              <span className="flex items-center gap-1">
                <Camera className="w-4 h-4" />
                Camera
              </span>
              <span>•</span>
              <span>Gallery</span>
            </div>
          </div>
        </label>
      </motion.div>

      {/* Quick Tips */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-8 text-left"
      >
        <p className="text-xs font-medium text-neutral-500 mb-3 uppercase tracking-wide">
          For best results:
        </p>
        <ul className="space-y-2">
          {[
            "Full body or 3/4 view works best",
            "Good lighting improves accuracy",
            "Include shoes and accessories"
          ].map((tip, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-neutral-600">
              <Check className="w-4 h-4 text-success-500 mt-0.5 flex-shrink-0" />
              {tip}
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
};

const AnalyzingView = ({ imagePreview }: { imagePreview: string | null }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Initializing analysis...');

  const steps = [
    { label: "Analyzing", icon: Scan },
    { label: "Color Matching", icon: Palette },
    { label: "Fit Assessment", icon: Shirt },
    { label: "Generating", icon: Sparkles }
  ];

  const statusMessages = [
    "Analyzing color harmony...",
    "Assessing fit and proportion...",
    "Checking style cohesion...",
    "Generating recommendations..."
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep(prev => {
        const next = (prev + 1) % steps.length;
        setStatusMessage(statusMessages[next]);
        return next;
      });
    }, 1500); // Change step every 1.5 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="glass-card p-8 md:p-12 text-center">
      {/* Image Preview */}
      {imagePreview && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mb-8"
        >
          <div className="w-64 h-64 mx-auto rounded-2xl overflow-hidden shadow-soft-lg relative">
            <img
              src={imagePreview}
              alt="Uploaded outfit"
              className="w-full h-full object-cover"
            />
            {/* Processing Overlay */}
            <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px] flex items-center justify-center">
              <div className="bg-white/90 backdrop-blur-xl rounded-xl px-4 py-2 shadow-soft">
                <span className="text-sm font-medium text-neutral-800">Analyzing...</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Animated Progress */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-3 mb-6">
          {steps.map((step, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className={`
                w-10 h-10 rounded-full flex items-center justify-center
                transition-all duration-500
                ${i <= currentStep
                  ? 'bg-sage-100 text-sage-700'
                  : 'bg-neutral-100 text-neutral-400'
                }
              `}>
                {i < currentStep ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <step.icon className="w-5 h-5" />
                )}
              </div>
              <span className={`
                text-xs font-medium
                ${i <= currentStep ? 'text-neutral-700' : 'text-neutral-400'}
              `}>
                {step.label}
              </span>
            </div>
          ))}
        </div>

        {/* Animated Status Text */}
        <motion.p
          key={statusMessage}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-neutral-600"
        >
          {statusMessage}
        </motion.p>

        {/* Estimated Time */}
        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-neutral-500">
          <Clock className="w-3 h-3" />
          Usually takes 3-5 seconds
        </div>
      </motion.div>
    </div>
  );
};

const ResultsView = ({ result, imagePreview, onReset, confidenceScore }: { result: any, imagePreview: string | null, onReset: () => void, confidenceScore: number }) => {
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

  const verdictColor = getVerdictColor(result.verdict);

  const getVerdictIcon = (color: string) => {
    switch (color) {
      case 'success':
        return <CheckCircle2 className="w-12 h-12 text-success-600" />;
      case 'warning':
        return <TrendingUp className="w-12 h-12 text-warning-600" />;
      case 'error':
        return <XCircle className="w-12 h-12 text-error-600" />;
      default:
        return <Sparkles className="w-12 h-12 text-neutral-600" />;
    }
  };

  const getVerdictText = (verdict: string, color: string) => {
    if (color === 'success') {
      if (verdict.toLowerCase().includes('polished')) return 'Polished & Put-Together';
      if (verdict.toLowerCase().includes('excellent')) return 'Excellent Choice!';
      if (verdict.toLowerCase().includes('coordinated')) return 'Well Coordinated';
      return 'Great Style!';
    }
    if (color === 'warning') {
      if (verdict.toLowerCase().includes('solid')) return 'Solid Foundation';
      if (verdict.toLowerCase().includes('tweak')) return 'Looking Good!';
      return 'On the Right Track';
    }
    return 'Needs Refinement';
  };

  return (
    <div className="space-y-6">
      {/* Verdict Header */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        className="glass-card p-8 text-center"
      >
        <div className="flex justify-center mb-4">
          {getVerdictIcon(verdictColor)}
        </div>

        <h2 className={`text-2xl md:text-3xl font-normal tracking-tight mb-2 ${
          verdictColor === 'success' ? 'text-success-700' :
          verdictColor === 'warning' ? 'text-neutral-800' :
          'text-error-700'
        }`}>
          {getVerdictText(result.verdict, verdictColor)} {verdictColor === 'success' && '✨'}
        </h2>

        {/* Confidence Score */}
        <div className="flex items-center justify-center gap-2 mb-3">
          <span className="text-sm text-neutral-600">Confidence</span>
          <div className="w-32 h-2 bg-neutral-200 rounded-full overflow-hidden">
            <motion.div
              className={`h-full ${
                verdictColor === 'success' ? 'bg-success-500' :
                verdictColor === 'warning' ? 'bg-warning-500' :
                'bg-error-500'
              }`}
              initial={{ width: 0 }}
              animate={{ width: `${confidenceScore * 10}%` }}
              transition={{ delay: 0.5, duration: 0.8 }}
            />
          </div>
          <span className="text-sm font-medium text-neutral-800">
            {confidenceScore}/10
          </span>
        </div>

        <p className="text-sm text-neutral-600">
          {result.summary}
        </p>
      </motion.div>

      {/* Main Content: Image + Key Insights */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Image Section */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-4"
        >
          {imagePreview && (
            <img
              src={imagePreview}
              alt="Analyzed outfit"
              className="w-full rounded-lg object-cover"
            />
          )}
        </motion.div>

        {/* Key Insights Section */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-3"
        >
          <h3 className="text-lg font-medium text-neutral-800 mb-4">
            Quick Assessment
          </h3>

          {[
            { label: 'Color Harmony', status: verdictColor === 'success' ? 'good' : 'neutral', icon: Palette },
            { label: 'Fit & Proportion', status: 'neutral', icon: Scaling },
            { label: 'Occasion Match', status: verdictColor === 'success' ? 'good' : 'neutral', icon: CheckCircle2 },
            { label: 'Personal Style', status: verdictColor === 'success' ? 'good' : 'neutral', icon: Sparkles },
          ].map((insight, idx) => (
            <motion.div
              key={insight.label}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + idx * 0.1 }}
              className="flex items-center gap-3 p-3 bg-white/50 rounded-lg"
            >
              <insight.icon className={`w-5 h-5 ${
                insight.status === 'good' ? 'text-success-500' :
                'text-neutral-600'
              }`} />
              <span className="text-sm text-neutral-700">{insight.label}</span>
              {insight.status === 'good' && (
                <Check className="w-4 h-4 text-success-500 ml-auto" />
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Detailed Recommendations */}
      {result.recommendations && result.recommendations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-8"
        >
          <h3 className="text-xl font-medium text-neutral-800 mb-4">
            Enhancement Suggestions
          </h3>

          <div className="space-y-4">
            {result.recommendations.map((rec: any, index: number) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 + index * 0.1 }}
                className="glass-card-sage p-5 hover:shadow-soft-lg transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-full bg-success-100 flex items-center justify-center">
                      <Lightbulb className="w-5 h-5 text-success-600" />
                    </div>
                  </div>

                  <div className="flex-1">
                    <h4 className="font-medium text-neutral-800 mb-2">
                      Suggestion {index + 1}
                    </h4>
                    <p className="text-sm text-neutral-700 leading-relaxed">
                      {rec.suggestion}
                    </p>

                    {/* Citations with file search support */}
                    {result.citations?.[index] && (
                      <div className="mt-3 pt-3 border-t border-white/30">
                        <button className="flex items-center gap-2 text-xs text-sage-600 hover:text-sage-700 group">
                          <BookOpen className="w-3 h-3" />
                          <span>Based on: {result.citations[index].source || 'Style Guide'}</span>
                          <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="grid md:grid-cols-3 gap-3"
      >
        <button
          onClick={onReset}
          className="btn-primary flex items-center justify-center gap-2"
        >
          <Camera className="w-4 h-4" />
          Try Another Look
        </button>

        <button className="btn-secondary flex items-center justify-center gap-2">
          <History className="w-4 h-4" />
          Style History
        </button>

        <button className="btn-secondary flex items-center justify-center gap-2">
          <Bookmark className="w-4 h-4" />
          Save This Look
        </button>
      </motion.div>

      {/* Floating Re-check Button */}
      <button
        onClick={onReset}
        className="fixed bottom-8 right-8 w-14 h-14 bg-black text-white rounded-full shadow-luxury hover:shadow-luxury-lg transition-all flex items-center justify-center hover:scale-105 z-50"
        title="Quick re-check"
      >
        <RotateCcw className="w-6 h-6" />
      </button>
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
        <div className="bg-neutral-50 rounded-xl p-4 mb-6 text-left">
          <p className="text-sm font-medium text-neutral-700 mb-2">
            Supported formats:
          </p>
          <ul className="space-y-1 text-xs text-neutral-600">
            <li>• JPG, JPEG</li>
            <li>• PNG</li>
            <li>• WebP</li>
          </ul>
        </div>
      );
    }

    if (errorType === 'size') {
      return (
        <div className="bg-neutral-50 rounded-xl p-4 mb-6 text-left">
          <p className="text-sm font-medium text-neutral-700 mb-2">
            Image size tips:
          </p>
          <ul className="space-y-1 text-xs text-neutral-600">
            <li>• Maximum file size: 10MB</li>
            <li>• Try compressing the image</li>
            <li>• Use your phone's camera at normal quality</li>
          </ul>
        </div>
      );
    }

    if (errorType === 'network') {
      return (
        <div className="bg-neutral-50 rounded-xl p-4 mb-6 text-left">
          <p className="text-sm font-medium text-neutral-700 mb-2">
            Check your connection:
          </p>
          <ul className="space-y-1 text-xs text-neutral-600">
            <li>• Ensure stable WiFi or cellular connection</li>
            <li>• Try again in a moment</li>
          </ul>
        </div>
      );
    }

    if (errorType === 'quota') {
      return (
        <div className="bg-neutral-50 rounded-xl p-4 mb-6 text-left">
          <p className="text-sm font-medium text-neutral-700 mb-2">
            Service status:
          </p>
          <ul className="space-y-1 text-xs text-neutral-600">
            <li>• We're experiencing high demand</li>
            <li>• Please wait a few minutes and try again</li>
          </ul>
        </div>
      );
    }

    return null;
  };

  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      className="glass-card p-8 md:p-12 text-center"
    >
      <div className="flex justify-center mb-6">
        {getErrorIcon()}
      </div>

      <h2 className="text-2xl font-medium text-neutral-800 mb-3">
        Unable to Analyze
      </h2>

      <p className="text-neutral-600 mb-6 max-w-sm mx-auto">
        {error || 'An unexpected error occurred.'}
      </p>

      {/* Error-Specific Help */}
      {getErrorHelp()}

      <div className="flex items-center justify-center gap-3">
        <button
          onClick={onReset}
          className="btn-primary flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Try Again
        </button>
        <button
          onClick={() => window.location.href = '/contact'}
          className="btn-secondary flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4" />
          Contact Support
        </button>
      </div>
    </motion.div>
  );
};
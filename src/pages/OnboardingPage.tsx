import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { profileService } from '../services/supabaseClient';
import useDemographicsDetection from '../hooks/useDemographicsDetection';
import {
  User,
  Calendar,
  Heart,
  Target,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Loader2,
  AlertCircle,
  ShieldCheck,
  ChevronLeft,
} from 'lucide-react';

const STEPS = ['gender', 'age', 'lifestyle', 'goals', 'complete'] as const;

const ETHNICITY_LABELS: Record<string, string> = {
  caucasian: 'Caucasian / European',
  african: 'African / African American',
  'east-asian': 'East Asian',
  'south-asian': 'South Asian',
  hispanic: 'Hispanic / Latino',
  'middle-eastern': 'Middle Eastern',
  mixed: 'Mixed / Multiracial',
  other: 'Other',
  'prefer-not-to-say': 'Prefer not to say',
};

const SKIN_TYPE_LABELS: Record<string, string> = {
  oily: 'Oily',
  dry: 'Dry',
  combination: 'Combination',
  normal: 'Normal',
  sensitive: 'Sensitive',
};

const cardVariants = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

function formatEthnicity(value?: string | null) {
  if (!value) return 'Not detected yet';
  return ETHNICITY_LABELS[value] || value.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatSkinType(value?: string | null) {
  if (!value) return 'Not detected yet';
  return SKIN_TYPE_LABELS[value] || value.charAt(0).toUpperCase() + value.slice(1);
}

function formatFitzpatrick(value?: string | null) {
  if (!value) return null;
  return `Fitzpatrick ${value.toUpperCase()}`;
}

function formatConfidence(value?: number | null) {
  if (value == null) return null;
  return `${Math.round(value * 100)}%`;
}

export function OnboardingPage() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    gender: '',
    age: '',
    lifestyle: '',
    goals: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [persistedDetectionKey, setPersistedDetectionKey] = useState<string | null>(null);

  const isEditing = Boolean(profile?.onboarding_completed);

  useEffect(() => {
    if (!profile) return;

    setFormData({
      gender: profile.gender === 'female' || profile.gender === 'male' ? profile.gender : '',
      age: profile.age?.toString() ?? '',
      lifestyle: profile.lifestyle_factors ?? '',
      goals: profile.health_goals ?? '',
    });
  }, [profile]);

  const {
    status: detectionStatus,
    detection: detectionData,
    message: detectionMessage,
    error: detectionError,
    isLoading: detectionLoading,
    retry: retryDetection,
  } = useDemographicsDetection({
    enabled: Boolean(user),
    imageUrl: profile?.avatar_url ?? undefined,
    initialEthnicity: profile?.ethnicity,
    initialSkinType: profile?.skin_type,
  });

  useEffect(() => {
    if (!user || detectionStatus !== 'success' || !detectionData) {
      return;
    }

    const key = `${detectionData.ethnicity ?? 'null'}|${detectionData.skinType ?? 'null'}`;
    if (!detectionData.ethnicity && !detectionData.skinType) {
      return;
    }

    if (persistedDetectionKey === key) {
      return;
    }

    const profileKey = `${profile?.ethnicity ?? 'null'}|${profile?.skin_type ?? 'null'}`;
    if (profileKey === key) {
      setPersistedDetectionKey(key);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const { error: updateError } = await profileService.updateDemographics(user.id, {
          ethnicity: detectionData.ethnicity ?? null,
          skin_type: detectionData.skinType ?? null,
        });

        if (updateError) {
          throw updateError;
        }

        if (!cancelled) {
          setPersistedDetectionKey(key);
          await refreshProfile();
        }
      } catch (err) {
        console.error('[DEMOGRAPHICS] Auto-save failed:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [detectionData, detectionStatus, persistedDetectionKey, profile?.ethnicity, profile?.skin_type, refreshProfile, user]);

  const stepsWithoutComplete = STEPS.length - 1;
  const progressIndex = Math.min(currentStep, stepsWithoutComplete);
  const progressPercent = Math.round((progressIndex / stepsWithoutComplete) * 100);

  const genderOptions = useMemo(
    () => [
      {
        value: 'female' as const,
        label: 'Female',
        description: 'Optimized for feminine anthropometric benchmarks and care pathways.',
      },
      {
        value: 'male' as const,
        label: 'Male',
        description: 'Tailors analysis towards masculine structure and grooming cues.',
      },
    ],
    []
  );

  const lifestyleOptions = useMemo(
    () => [
      { value: '', label: 'Select lifestyle (optional)' },
      { value: 'active', label: 'Active (regular exercise)' },
      { value: 'moderate', label: 'Moderate activity' },
      { value: 'sedentary', label: 'Sedentary' },
      { value: 'athlete', label: 'Athlete / High performance' },
    ],
    []
  );

  const isAgeValid = useMemo(() => {
    const ageNumber = Number.parseInt(formData.age, 10);
    return !Number.isNaN(ageNumber) && ageNumber >= 13 && ageNumber <= 120;
  }, [formData.age]);

  const goToStep = (index: number) => {
    setCurrentStep(Math.min(Math.max(index, 0), STEPS.length - 1));
  };

  const handleGenderSelect = (value: 'female' | 'male') => {
    setFormData((prev) => ({ ...prev, gender: value }));
    setError(null);
    goToStep(1);
  };

  const handleAgeContinue = () => {
    if (!isAgeValid) {
      setError('Please enter a valid age between 13 and 120.');
      return;
    }
    setError(null);
    goToStep(2);
  };

  const handleLifestyleContinue = () => {
    setError(null);
    goToStep(3);
  };

  const handleSubmitFlow = async (overrides?: Partial<typeof formData>) => {
    if (!user) {
      setError('You must be logged in to continue.');
      return;
    }

    const payload = { ...formData, ...overrides };
    const ageNumber = Number.parseInt(payload.age, 10);

    if (!payload.gender) {
      setError('Please select a gender to continue.');
      goToStep(0);
      return;
    }

    if (Number.isNaN(ageNumber) || ageNumber < 13 || ageNumber > 120) {
      setError('Please enter a valid age between 13 and 120.');
      goToStep(1);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const { error: updateError } = await profileService.updateDemographics(user.id, {
        age: ageNumber,
        gender: payload.gender,
        lifestyle_factors: payload.lifestyle || null,
        health_goals: payload.goals || null,
        ethnicity: detectionData?.ethnicity ?? profile?.ethnicity ?? null,
        skin_type: detectionData?.skinType ?? profile?.skin_type ?? null,
        onboarding_completed: true,
      });

      if (updateError) {
        throw updateError;
      }

      setFormData(payload);
      await refreshProfile();
      setCompleted(true);
      goToStep(STEPS.length - 1);
    } catch (err) {
      console.error('Onboarding save error:', err);
      const message = err instanceof Error ? err.message : 'Failed to save your onboarding details.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkipGoals = () => handleSubmitFlow({ goals: '' });
  const handleGoalsSubmit = () => handleSubmitFlow();

  const handleBack = () => {
    if (currentStep === 0 || isSubmitting) return;
    goToStep(currentStep - 1);
  };

  const handlePrimaryCompletion = () => {
    const target = isEditing ? '/profile' : '/analysis';
    navigate(target);
  };

  const handleSecondaryCompletion = () => {
    const target = isEditing ? '/analysis' : '/';
    navigate(target);
  };

  const resolvedDetectionStatus = detectionStatus === 'idle' && detectionLoading ? 'detecting' : detectionStatus;

  const detectionBanner = () => {
    if (currentStep === STEPS.length - 1) {
      return null;
    }

    if (resolvedDetectionStatus === 'success' && detectionData) {
      const summaryParts = [
        detectionData.ethnicity ? formatEthnicity(detectionData.ethnicity) : null,
        detectionData.skinType ? `${formatSkinType(detectionData.skinType)} skin` : null,
      ].filter(Boolean);

      const confidenceParts = [
        detectionData.ethnicityConfidence != null ? `Ethnicity ${formatConfidence(detectionData.ethnicityConfidence)}` : null,
        detectionData.skinTypeConfidence != null ? `Skin ${formatConfidence(detectionData.skinTypeConfidence)}` : null,
        formatFitzpatrick(detectionData.fitzpatrickType),
      ].filter(Boolean);

      return (
        <div className="glass-card-sage border border-sage-100/50 rounded-xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-sage-50 flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-4 h-4 text-sage-100" />
              </div>
              <div>
                <p className="text-sm text-black font-medium tracking-tight">
                  Auto-detected: {summaryParts.length > 0 ? summaryParts.join(' • ') : 'Calibrating...'}
                </p>
                {confidenceParts.length > 0 && (
                  <p className="text-xs text-neutral-600 mt-1">{confidenceParts.join(' • ')}</p>
                )}
                {detectionData.explanation && (
                  <p className="text-xs text-neutral-500 mt-2 leading-relaxed">
                    {detectionData.explanation}
                  </p>
                )}
              </div>
            </div>
            {detectionData.reviewRecommended && (
              <span className="text-xs text-neutral-600 bg-white/70 border border-neutral-200 px-3 py-1 rounded-full">
                Manual review recommended
              </span>
            )}
          </div>
        </div>
      );
    }

    if (resolvedDetectionStatus === 'pending') {
      return (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-neutral-500" />
            <span>{detectionMessage || 'Upload a clear, front-facing photo to enable automatic detection.'}</span>
          </div>
          <button
            type="button"
            onClick={retryDetection}
            className="text-sm font-medium text-black underline-offset-4 hover:underline"
            disabled={detectionLoading}
          >
            Retry detection
          </button>
        </div>
      );
    }

    if (resolvedDetectionStatus === 'error') {
      return (
        <div className="rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{detectionError || 'We could not detect your demographics automatically.'}</span>
          </div>
          <button
            type="button"
            onClick={retryDetection}
            className="text-sm font-medium underline-offset-4 hover:underline"
            disabled={detectionLoading}
          >
            Try again
          </button>
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-neutral-200 bg-white/70 px-4 py-3 text-sm text-neutral-600 flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-neutral-500" />
        <span>Detecting your skin type and ethnic background...</span>
      </div>
    );
  };

  const showBackButton = currentStep > 0 && currentStep < STEPS.length - 1;

  return (
    <div className="min-h-screen bg-liquid flex items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-3xl relative z-10"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, duration: 0.45 }}
            className="inline-flex items-center justify-center w-16 h-16 bg-sage-50 rounded-full mb-6"
          >
            <User className="w-8 h-8 text-sage-100" />
          </motion.div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-normal text-black mb-4 tracking-tight">
            {isEditing ? 'Refresh Your Profile' : 'Welcome to FACE│SCIENT'}
          </h1>
          <p className="text-base sm:text-lg text-neutral-600 max-w-2xl mx-auto leading-relaxed">
            {isEditing
              ? 'Keep your personalization settings up to date so every analysis reflects your latest goals and context.'
              : 'A few quick steps help us tailor facial insights, care guidance, and lifestyle recommendations uniquely to you.'}
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.45 }}
          className="glass-card p-6 sm:p-8 md:p-10"
        >
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs font-medium tracking-wide text-neutral-500 mb-2">
              <span>Step {Math.min(currentStep + 1, STEPS.length - 1)} of {STEPS.length - 1}</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
              <div
                className="h-full bg-black transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mb-6 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700"
            >
              {error}
            </motion.div>
          )}

          {detectionBanner()}

          <div className="mt-6">
            <AnimatePresence mode="wait">
              {currentStep === 0 && (
                <motion.div
                  key="step-gender"
                  variants={cardVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ duration: 0.35 }}
                >
                  <p className="text-sm text-neutral-600 mb-6">
                    Select the option that aligns best so we can calibrate your baseline metrics instantly.
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {genderOptions.map((option) => {
                      const isActive = formData.gender === option.value;
                      return (
                        <motion.button
                          key={option.value}
                          type="button"
                          onClick={() => handleGenderSelect(option.value)}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.99 }}
                          className={`group relative overflow-hidden rounded-xl border px-5 py-6 text-left transition-all duration-300 ${
                            isActive
                              ? 'border-black bg-black text-white shadow-[0_20px_60px_-30px_rgba(0,0,0,0.45)]'
                              : 'border-neutral-200 bg-white hover:border-black/40 hover:bg-neutral-50'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-lg font-medium tracking-tight">{option.label}</span>
                              {isActive && <CheckCircle className="w-5 h-5" />}
                            </div>
                            <p
                              className={`text-sm leading-relaxed ${
                                isActive ? 'text-white/80' : 'text-neutral-600'
                              }`}
                            >
                              {option.description}
                            </p>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {currentStep === 1 && (
                <motion.div
                  key="step-age"
                  variants={cardVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ duration: 0.35 }}
                >
                  <label htmlFor="age" className="flex items-center gap-2 text-sm font-medium text-black mb-3">
                    <Calendar className="w-4 h-4 text-neutral-500" /> How old are you?
                  </label>
                  <div className="flex items-center gap-4">
                    <input
                      id="age"
                      name="age"
                      type="number"
                      min={13}
                      max={120}
                      value={formData.age}
                      onChange={(event) => setFormData((prev) => ({ ...prev, age: event.target.value }))}
                      className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-3 text-lg text-black focus:border-black focus:outline-none focus:ring-2 focus:ring-black/10"
                      placeholder="Enter your age"
                    />
                  </div>
                  <p className="text-xs text-neutral-500 mt-2">
                    Age helps us apply the right aging models and skin biology assumptions.
                  </p>
                  <div className="mt-8 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="flex items-center gap-2 text-sm text-neutral-600 hover:text-black"
                      disabled={isSubmitting}
                    >
                      <ChevronLeft className="w-4 h-4" /> Back
                    </button>
                    <button
                      type="button"
                      onClick={handleAgeContinue}
                      className="btn-glass px-6 py-2 text-sm"
                      disabled={!isAgeValid || isSubmitting}
                    >
                      Continue
                    </button>
                  </div>
                </motion.div>
              )}

              {currentStep === 2 && (
                <motion.div
                  key="step-lifestyle"
                  variants={cardVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ duration: 0.35 }}
                >
                  <label htmlFor="lifestyle" className="flex items-center gap-2 text-sm font-medium text-black mb-3">
                    <Heart className="w-4 h-4 text-neutral-500" /> Describe your lifestyle
                  </label>
                  <select
                    id="lifestyle"
                    name="lifestyle"
                    value={formData.lifestyle}
                    onChange={(event) => setFormData((prev) => ({ ...prev, lifestyle: event.target.value }))}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-3 text-black focus:border-black focus:outline-none focus:ring-2 focus:ring-black/10"
                  >
                    {lifestyleOptions.map((option) => (
                      <option key={option.value || 'blank'} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-neutral-500 mt-2">
                    Lifestyle insights help us calibrate recommendations for recovery, skin resilience, and energy balance.
                  </p>
                  <div className="mt-8 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="flex items-center gap-2 text-sm text-neutral-600 hover:text-black"
                      disabled={isSubmitting}
                    >
                      <ChevronLeft className="w-4 h-4" /> Back
                    </button>
                    <button
                      type="button"
                      onClick={handleLifestyleContinue}
                      className="btn-glass px-6 py-2 text-sm"
                      disabled={isSubmitting}
                    >
                      Continue
                    </button>
                  </div>
                </motion.div>
              )}

              {currentStep === 3 && (
                <motion.div
                  key="step-goals"
                  variants={cardVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ duration: 0.35 }}
                >
                  <label htmlFor="goals" className="flex items-center gap-2 text-sm font-medium text-black mb-3">
                    <Target className="w-4 h-4 text-neutral-500" /> Health & beauty goals
                  </label>
                  <textarea
                    id="goals"
                    name="goals"
                    rows={4}
                    value={formData.goals}
                    onChange={(event) => setFormData((prev) => ({ ...prev, goals: event.target.value }))}
                    placeholder="e.g., Improve skin texture, reduce fine lines, enhance jawline definition, optimize sleep hygiene..."
                    className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-3 text-sm text-black focus:border-black focus:outline-none focus:ring-2 focus:ring-black/10"
                  />
                  <p className="text-xs text-neutral-500 mt-2">
                    Share as much or as little as you like. Specific goals help the AI prioritize your roadmap.
                  </p>
                  <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="flex items-center gap-2 text-sm text-neutral-600 hover:text-black"
                      disabled={isSubmitting}
                    >
                      <ChevronLeft className="w-4 h-4" /> Back
                    </button>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        onClick={handleSkipGoals}
                        className="rounded-lg border border-neutral-300 px-6 py-2 text-sm text-black hover:bg-neutral-50 disabled:opacity-60"
                        disabled={isSubmitting}
                      >
                        Skip for now
                      </button>
                      <button
                        type="button"
                        onClick={handleGoalsSubmit}
                        className="btn-glass px-6 py-2 text-sm flex items-center gap-2"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Saving
                          </>
                        ) : (
                          <>
                            Complete setup <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {currentStep === 4 && (
                <motion.div
                  key="step-complete"
                  variants={cardVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ duration: 0.35 }}
                  className="text-center"
                >
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 rounded-full bg-sage-50 flex items-center justify-center mb-5">
                      <Sparkles className="w-7 h-7 text-sage-100" />
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-normal text-black tracking-tight mb-3">
                      Welcome to FACE│SCIENT!
                    </h2>
                    <p className="text-sm sm:text-base text-neutral-600 max-w-md mx-auto leading-relaxed">
                      {completed
                        ? 'Your personalization profile is saved. We have everything we need to provide tailored insights for your next analysis.'
                        : 'Profile saved. You can revisit and refine your preferences anytime from your profile.'}
                    </p>
                    {detectionData && (
                      <div className="mt-6 glass-card-sage border border-sage-100/60 px-5 py-4 rounded-xl text-sm text-neutral-700">
                        <p className="font-medium text-black mb-1">
                          Auto calibration ready
                        </p>
                        <p>
                          {formatEthnicity(detectionData.ethnicity)} • {formatSkinType(detectionData.skinType)}
                          {detectionData.fitzpatrickType ? ` • ${formatFitzpatrick(detectionData.fitzpatrickType)}` : ''}
                        </p>
                      </div>
                    )}
                    <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handlePrimaryCompletion}
                        className="btn-glass px-6 py-2 text-sm flex items-center gap-2"
                      >
                        {isEditing ? 'Return to profile' : 'Start your first analysis'}
                      </button>
                      <button
                        type="button"
                        onClick={handleSecondaryCompletion}
                        className="rounded-lg border border-neutral-300 px-6 py-2 text-sm text-black hover:bg-neutral-50"
                      >
                        {isEditing ? 'Go to analysis' : 'Explore later'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {showBackButton && (
            <div className="mt-6 flex justify-start">
              <button
                type="button"
                onClick={handleBack}
                className="flex items-center gap-2 text-xs uppercase tracking-wider text-neutral-500 hover:text-black"
                disabled={isSubmitting}
              >
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

export default OnboardingPage;

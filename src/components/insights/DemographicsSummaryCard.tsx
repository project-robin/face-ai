import { AlertCircle, Loader2, RefreshCcw, ShieldCheck, Sparkles } from 'lucide-react';
import type { DemographicDetection } from '../../services/demographicsService';

export type DemographicStatus = 'idle' | 'loading' | 'success' | 'error';

const ETHNICITY_LABELS: Record<string, string> = {
  caucasian: 'Caucasian / European',
  'east-asian': 'East Asian',
  east_asian: 'East Asian',
  asian: 'East Asian',
  'south-asian': 'South Asian',
  south_asian: 'South Asian',
  southeast_asian: 'Southeast Asian',
  'middle-eastern': 'Middle Eastern',
  middle_eastern: 'Middle Eastern',
  african: 'African / African American',
  african_american: 'African American',
  african_caribbean: 'African Caribbean',
  afro_latino: 'Afro-Latino',
  hispanic: 'Hispanic / Latino',
  latin_american: 'Latin American',
  indigenous: 'Indigenous',
  pacific_islander: 'Pacific Islander',
  mediterranean: 'Mediterranean',
  northern_european: 'Northern European',
  eastern_european: 'Eastern European',
  western_european: 'Western European',
  mixed: 'Mixed / Multiracial',
  other: 'Other',
  uncertain: 'Not detected',
};

const SKIN_TYPE_LABELS: Record<string, string> = {
  oily: 'Oily',
  very_oily: 'Very Oily',
  dry: 'Dry',
  very_dry: 'Very Dry',
  combination: 'Combination',
  normal: 'Normal',
  balanced: 'Balanced',
  sensitive: 'Sensitive',
  uncertain: 'Not detected',
};

const FACE_SHAPE_LABELS: Record<string, string> = {
  oval: 'Oval',
  round: 'Round',
  square: 'Square',
  heart: 'Heart',
  diamond: 'Diamond',
  rectangular: 'Rectangular',
  triangle: 'Triangle',
};

const HAIR_TYPE_LABELS: Record<string, string> = {
  straight: 'Straight',
  wavy: 'Wavy',
  curly: 'Curly',
  coily: 'Coily',
  shaved: 'Shaved',
  bald: 'Bald',
  covered: 'Covered',
};

interface DemographicsSummaryCardProps {
  status: DemographicStatus;
  detection: DemographicDetection | null;
  error?: string | null;
  onRetry?: () => void;
}

function formatConfidence(value: number | null | undefined) {
  if (value == null) {
    return null;
  }
  return `${Math.round(value * 100)}% confidence`;
}

function formatDetectionValue(value: string | null | undefined, lookup: Record<string, string>) {
  if (!value) {
    return 'Not detected';
  }
  return lookup[value] || value;
}

export function DemographicsSummaryCard({ status, detection, error, onRetry }: DemographicsSummaryCardProps) {
  if (status === 'idle' && !detection) {
    return null;
  }

  if (status === 'loading') {
    return (
      <div className="glass-card p-6 flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-sage-100 flex items-center justify-center">
          <Loader2 className="w-5 h-5 text-black animate-spin" />
        </div>
        <div>
          <p className="text-sm font-medium text-black">Analyzing demographic markers…</p>
          <p className="text-xs text-neutral-600 mt-1">
            We’re calibrating ethnicity, skin type, face shape, and hair classification from your analysis image.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="glass-card border border-red-200 bg-red-50 p-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-red-700" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-red-800">We couldn’t complete demographic detection</p>
            <p className="text-xs text-red-700 mt-2">
              {error || 'The AI could not read enough signal from this image. Try a brighter, front-facing photo and rerun the analysis.'}
            </p>
            {onRetry && (
              <button
                onClick={onRetry}
                className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-red-800 hover:text-red-900"
              >
                <RefreshCcw className="w-4 h-4" />
                Retry detection
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const ethnicityLabel = formatDetectionValue(detection?.ethnicity, ETHNICITY_LABELS);
  const skinTypeLabel = formatDetectionValue(detection?.skinType, SKIN_TYPE_LABELS);
  const faceShapeLabel = formatDetectionValue(detection?.faceShape, FACE_SHAPE_LABELS);
  const hairTypeLabel = formatDetectionValue(detection?.hairType, HAIR_TYPE_LABELS);
  const fitzpatrickLabel = detection?.fitzpatrickType
    ? `Fitzpatrick ${detection.fitzpatrickType.toUpperCase()}`
    : null;

  return (
    <div className="glass-card p-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-sage-100 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-black" />
            </div>
            <div>
              <p className="text-sm font-semibold text-black">AI Demographic Insights</p>
              <p className="text-xs text-neutral-600">Automatically derived from your latest analysis photo</p>
            </div>
          </div>
          {detection?.reviewRecommended && (
            <span className="text-[11px] uppercase tracking-wide bg-yellow-100 text-yellow-900 px-3 py-1 rounded-full">
              Manual review suggested
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DemographicMetric
            label="Ethnicity"
            value={ethnicityLabel}
            confidence={formatConfidence(detection?.ethnicityConfidence)}
          />
          <DemographicMetric
            label="Skin Type"
            value={skinTypeLabel}
            confidence={formatConfidence(detection?.skinTypeConfidence)}
          />
          <DemographicMetric
            label="Face Shape"
            value={faceShapeLabel}
            confidence={formatConfidence(detection?.faceShapeConfidence)}
          />
          <DemographicMetric
            label="Hair Type"
            value={hairTypeLabel}
            confidence={formatConfidence(detection?.hairTypeConfidence)}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-600">
            {fitzpatrickLabel && (
              <span className="inline-flex items-center gap-2 bg-neutral-100 rounded-full px-3 py-1">
                <ShieldCheck className="w-4 h-4 text-neutral-700" />
                {fitzpatrickLabel}
              </span>
            )}
            {detection?.explanation && (
              <span className="text-neutral-600">{detection.explanation}</span>
            )}
          </div>
          {onRetry && (
            <button
              onClick={onRetry}
              className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 hover:text-black"
            >
              <RefreshCcw className="w-4 h-4" />
              Re-run detection
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface DemographicMetricProps {
  label: string;
  value: string;
  confidence: string | null;
}

function DemographicMetric({ label, value, confidence }: DemographicMetricProps) {
  return (
    <div className="p-4 rounded-xl bg-white/70 border border-neutral-100">
      <p className="text-xs uppercase tracking-wider text-neutral-500 mb-2">{label}</p>
      <p className="text-base font-semibold text-black">{value}</p>
      {confidence && <p className="text-[11px] text-neutral-500 mt-1">{confidence}</p>}
    </div>
  );
}

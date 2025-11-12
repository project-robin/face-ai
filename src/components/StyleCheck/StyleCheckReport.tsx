import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Sparkles,
  X
} from 'lucide-react';
import { StyleCheckPreview } from './StyleCheckPreview';
import { StyleCheckCard } from './StyleCheckCard';

interface Citation {
  source?: string;
  excerpt?: string;
  category?: string;
  relevanceScore?: number;
  url?: string;
}

export interface Recommendation {
  current: string;
  suggestion: string;
  reason: string;
  category?: string;
  priority?: 'high' | 'medium' | 'low' | string;
  citation?: Citation;
  citationValidated?: boolean;
}

export interface AnalysisResult {
  verdict?: string;
  verdictColor?: 'success' | 'warning' | 'error' | string;
  summary?: string;
  recommendations?: Recommendation[];
  citations?: Citation[];
  confidence?: number;
  positiveElements?: string[];
}

interface StyleCheckReportProps {
  imageUrl: string | null;
  analysisResult: AnalysisResult;
  onReset?: () => void;
  profileName?: string | null;
}

const CATEGORY_CONFIG = [
  { key: 'clothing', label: 'Clothing Style' },
  { key: 'hairstyle', label: 'Hairstyle' },
  { key: 'accessories', label: 'Accessories' },
  { key: 'color', label: 'Color' },
];

const VERDICT_STYLES: Record<string, string> = {
  success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  warning: 'bg-amber-50 border-amber-200 text-amber-700',
  error: 'bg-rose-50 border-rose-200 text-rose-700',
};

export function StyleCheckReport({
  imageUrl,
  analysisResult,
  onReset,
  profileName,
}: StyleCheckReportProps) {
  const groupedRecommendations = useMemo(() => {
    const result: Record<string, Recommendation[]> = {};
    (analysisResult.recommendations || []).forEach((recommendation) => {
      const normalizedCategory = (recommendation.category || 'general').toLowerCase();
      if (!result[normalizedCategory]) {
        result[normalizedCategory] = [];
      }
      result[normalizedCategory].push(recommendation);
    });
    return result;
  }, [analysisResult.recommendations]);

  const availableTabs = useMemo(() => {
    const tabsWithData = CATEGORY_CONFIG.filter(({ key }) => groupedRecommendations[key]?.length);
    if (tabsWithData.length === 0) {
      return CATEGORY_CONFIG;
    }
    return tabsWithData;
  }, [groupedRecommendations]);

  const [activeTab, setActiveTab] = useState(availableTabs[0]?.key || CATEGORY_CONFIG[0].key);

  useEffect(() => {
    if (!availableTabs.find((tab) => tab.key === activeTab)) {
      setActiveTab(availableTabs[0]?.key || CATEGORY_CONFIG[0].key);
    }
  }, [availableTabs, activeTab]);

  const activeRecommendations = groupedRecommendations[activeTab] || [];
  const priorityRecommendations = activeRecommendations.slice(0, 3);
  const supportingRecommendations = activeRecommendations.slice(3);

  const [expandedRecommendation, setExpandedRecommendation] = useState<Recommendation | null>(null);

  const hasConfidence = typeof analysisResult.confidence === 'number';
  const confidenceScore = hasConfidence
    ? Math.max(0, Math.min(10, analysisResult.confidence ?? 0))
    : null;

  const [showAllEvidence, setShowAllEvidence] = useState(false);

  const evidenceEntries = analysisResult.citations || [];
  const visibleEvidence = showAllEvidence ? evidenceEntries : evidenceEntries.slice(0, 3);

  const verdictClass = VERDICT_STYLES[analysisResult.verdictColor || ''] || VERDICT_STYLES.warning;

  const handleOpenDetails = (recommendation: Recommendation | null) => {
    setExpandedRecommendation(recommendation);
  };

  const toggleEvidenceVisibility = () => {
    setShowAllEvidence((prev) => !prev);
  };

  const truncateText = (value: string, limit = 140) => {
    if (!value) return '';
    return value.length > limit ? `${value.slice(0, limit - 1)}…` : value;
  };

  const getPriorityBadge = (priority?: string) => {
    const normalized = priority?.toLowerCase();
    switch (normalized) {
      case 'high':
        return {
          label: 'High priority',
          className: 'bg-rose-50 text-rose-600 border border-rose-100',
        };
      case 'medium':
        return {
          label: 'Medium priority',
          className: 'bg-amber-50 text-amber-600 border border-amber-100',
        };
      case 'low':
        return {
          label: 'Low priority',
          className: 'bg-emerald-50 text-emerald-600 border border-emerald-100',
        };
      default:
        return {
          label: 'Suggested tweak',
          className: 'bg-neutral-100 text-neutral-600 border border-neutral-200',
        };
    }
  };

  const expandedBadge = expandedRecommendation ? getPriorityBadge(expandedRecommendation.priority) : null;

  useEffect(() => {
    if (!expandedRecommendation || typeof document === 'undefined') {
      return;
    }

    const { style } = document.body;
    const previousOverflow = style.overflow;
    style.overflow = 'hidden';

    return () => {
      style.overflow = previousOverflow;
    };
  }, [expandedRecommendation]);

  return (
    <div className="relative min-h-screen bg-background-light text-[#100d1c]">
      <header className="z-40 border-b border-white/30 bg-background-light/95 backdrop-blur lg:sticky lg:top-0">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 md:h-16 md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-white text-neutral-700 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-ring md:h-9 md:w-9"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-[0.3em] text-neutral-500">
                <span>Style Check</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-black px-2 py-0.5 text-[10px] tracking-[0.25em] text-white">
                  {profileName ? profileName.toString() : 'You'}
                </span>
              </div>
              <h1 className="text-sm font-medium text-neutral-900 md:text-base">Personalized Style Report</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="hidden items-center gap-2 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-medium text-neutral-700 transition hover:-translate-y-0.5 hover:shadow focus-ring md:flex md:px-4 md:text-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Save PDF
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-xl bg-black px-3 py-2 text-xs font-medium text-white transition hover:-translate-y-0.5 hover:bg-neutral-800 hover:shadow-md focus-ring md:px-4 md:text-sm"
            >
              Start Over
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 md:py-10 md:px-8">
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_1fr] lg:gap-10">
          <div className="order-1 min-w-0 space-y-4 lg:order-1">
            <StyleCheckPreview
              imageUrl={imageUrl}
              alt="Analyzed look"
              className="max-h-[55vh] overflow-hidden sm:aspect-[3/4] md:max-h-[70vh]"
              imageClassName="h-full max-h-[55vh] w-full object-contain md:max-h-[70vh] md:object-cover"
            />
          </div>

          <div className="order-2 flex min-w-0 flex-col gap-6 lg:order-2">
            <div className="flex w-full flex-wrap items-center gap-1 overflow-x-auto rounded-full border border-black/5 bg-white/80 p-1 text-sm font-medium text-neutral-600 scrollbar-hide md:flex-nowrap md:overflow-visible">
              {availableTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 rounded-full px-4 py-2 text-center transition min-w-[140px] md:min-w-0 ${
                    activeTab === tab.key
                      ? 'bg-black text-white shadow-sm'
                      : 'hover:bg-black/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="glass-card w-full rounded-2xl border border-white/25 p-6">
              <div className="space-y-5">
                <div className="space-y-4">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-4 md:flex-nowrap">
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-400">Overview</p>
                      <p
                        className="text-sm leading-relaxed text-neutral-700 md:text-[0.97rem]"
                        style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                      >
                        {analysisResult.summary || 'Your outfit has been analyzed using evidence-based style principles.'}
                      </p>
                    </div>
                    <div className="flex min-w-0 flex-col items-end gap-2 text-right">
                      <div className={`inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium ${verdictClass}`}>
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span className="break-words text-balance">
                          {analysisResult.verdict || 'Style insight ready'}
                        </span>
                      </div>
                      {hasConfidence && confidenceScore !== null ? (
                        <div className="min-w-[140px] rounded-full border border-black/10 px-3 py-1 text-left text-[11px] font-medium text-neutral-600">
                          <span className="mr-2 uppercase tracking-[0.25em] text-neutral-400">Confidence</span>
                          <span className="font-semibold text-neutral-800">{confidenceScore}/10</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  {analysisResult.positiveElements?.length ? (
                    <div className="flex flex-wrap gap-2">
                      {analysisResult.positiveElements.slice(0, 3).map((item, index) => (
                        <span
                          key={`${item}-${index}`}
                          className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600"
                          title={item}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          {truncateText(item, 72)}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                {priorityRecommendations.length ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-500">
                        Priority actions
                      </h2>
                      <span className="text-xs text-neutral-400 md:flex-shrink-0">Tap to view steps</span>
                    </div>
                    <ol className="space-y-4">
                      {priorityRecommendations.map((recommendation, index) => {
                        const badge = getPriorityBadge(recommendation.priority);
                        return (
                          <li key={`${activeTab}-priority-${index}`} className="rounded-2xl border border-black/5 bg-white/80 p-4">
                            <div className="flex min-w-0 items-start gap-3">
                              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-sm font-semibold text-white">
                                {index + 1}
                              </div>
                              <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="flex-1 break-words text-base font-medium text-neutral-900">
                                    {truncateText(recommendation.suggestion, 90)}
                                  </p>
                                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}>
                                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                    {badge.label}
                                  </span>
                                </div>
                                <p className="break-words text-sm text-neutral-600">
                                  {truncateText(recommendation.reason, 160)}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetails(recommendation)}
                                  className="inline-flex items-center gap-2 text-sm font-medium text-neutral-800 transition hover:-translate-y-0.5 hover:text-black"
                                >
                                  View detailed guidance
                                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-black/5 bg-white/80 p-4 text-sm text-neutral-600">
                    You're in great shape for this category. Keep exploring the insights below for fine-tuning.
                  </div>
                )}
              </div>
            </div>

            {supportingRecommendations.length ? (
              <div className="space-y-4">
                {supportingRecommendations.map((recommendation, index) => (
                  <StyleCheckCard
                    key={`${activeTab}-${index}`}
                    title={truncateText(recommendation.suggestion, 90)}
                    summary={truncateText(recommendation.reason, 160)}
                    statusBadge={recommendation.priority ? {
                      label: `${recommendation.priority[0].toUpperCase()}${recommendation.priority.slice(1)} priority`,
                      tone:
                        recommendation.priority === 'high'
                          ? 'error'
                          : recommendation.priority === 'medium'
                          ? 'warning'
                          : 'neutral',
                    } : undefined}
                  >
                    <div className="space-y-3 text-neutral-700">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">Current</p>
                        <p className="mt-1 text-sm text-neutral-700">{recommendation.current}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">Why it matters</p>
                        <p className="mt-1 text-sm text-neutral-600">{recommendation.reason}</p>
                      </div>
                      {recommendation.citation?.source ? (
                        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-500">
                          <p className="font-medium text-neutral-700">Source</p>
                          <p className="mt-1">{recommendation.citation.source}</p>
                          {recommendation.citation.excerpt ? (
                            <p className="mt-1 text-neutral-500">{recommendation.citation.excerpt}</p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </StyleCheckCard>
                ))}
              </div>
            ) : null}

            {analysisResult.citations?.length ? (
              <div className="glass-card rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                    <p className="text-sm font-medium text-neutral-800">Evidence-backed insights</p>
                  </div>
                  {analysisResult.citations.length > 3 ? (
                    <button
                      type="button"
                      onClick={toggleEvidenceVisibility}
                      className="text-xs font-medium text-neutral-600 underline-offset-4 transition hover:text-neutral-900 hover:underline"
                    >
                      {showAllEvidence ? 'Show fewer' : 'Show more'}
                    </button>
                  ) : null}
                </div>
                <ul className="mt-4 space-y-3">
                  {visibleEvidence.map((citation, index) => (
                    <li key={index} className="rounded-2xl border border-black/5 bg-white/70 p-4">
                      <details className="group">
                        <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-neutral-900">{citation.source || 'Style Principle'}</p>
                            {citation.excerpt ? (
                              <p
                                className="mt-1 break-words text-xs text-neutral-500"
                                style={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                              >
                                {truncateText(citation.excerpt, 200)}
                              </p>
                            ) : null}
                          </div>
                          <span className="text-xs font-medium text-neutral-500 group-open:text-neutral-900 md:flex-shrink-0">
                            {citation.category ? citation.category : 'Details'}
                          </span>
                        </summary>
                        <div className="mt-3 space-y-3 text-sm text-neutral-600">
                          {citation.excerpt ? (
                            <p className="leading-relaxed text-neutral-600">{citation.excerpt}</p>
                          ) : null}
                          <div className="flex flex-wrap gap-3 text-xs text-neutral-400">
                            {typeof citation.relevanceScore === 'number' ? (
                              <span>Relevance: {Math.round(citation.relevanceScore * 100) / 100}</span>
                            ) : null}
                            {citation.url ? (
                              <a
                                href={citation.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-neutral-500 hover:text-neutral-900"
                              >
                                View source
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      </main>

      {expandedRecommendation ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 px-4 py-4 backdrop-blur-sm md:items-center md:py-8">
          <div className="relative w-full max-w-3xl overflow-hidden rounded-t-3xl bg-white shadow-2xl md:max-h-[90vh] md:rounded-3xl">
            <button
              type="button"
              onClick={() => handleOpenDetails(null)}
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white shadow-sm transition hover:bg-black/5"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex max-h-[75vh] flex-col gap-6 overflow-y-auto p-6 pt-8 md:max-h-[80vh] md:p-8">
              <div className="mx-auto -mt-4 mb-2 h-1.5 w-12 rounded-full bg-neutral-200 md:hidden" />

              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-white">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-500">Detailed guidance</p>
                    {expandedBadge ? (
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${expandedBadge.className}`}>
                        {expandedBadge.label}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="text-lg font-medium text-neutral-900 md:text-xl">{expandedRecommendation.suggestion}</h2>
                  <p className="text-sm text-neutral-600">{expandedRecommendation.reason}</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-black/5 bg-neutral-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-500">Current</p>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-700">{expandedRecommendation.current}</p>
                </div>
                {expandedRecommendation.citation?.excerpt ? (
                  <div className="rounded-2xl border border-black/5 bg-neutral-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-500">Why this works</p>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-700">{expandedRecommendation.citation.excerpt}</p>
                  </div>
                ) : null}
              </div>

              {expandedRecommendation.citation?.source ? (
                <div className="rounded-2xl border border-black/5 bg-neutral-50 p-4 text-sm text-neutral-600">
                  <p className="font-medium text-neutral-700">Source</p>
                  <p className="mt-1 text-neutral-600">{expandedRecommendation.citation.source}</p>
                  {expandedRecommendation.citation.url ? (
                    <a
                      href={expandedRecommendation.citation.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-neutral-800 hover:text-black"
                    >
                      View reference
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  ) : null}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenDetails(null)}
                  className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-black/5"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

import { AnalysisResult, TopAction } from '../services/geminiService';
import { AdaptivePlaybook, PlaybookPhase, PlaybookStep } from '../types/playbook';

const normalizeScore = (value: number): number => {
  if (Number.isNaN(value)) return 0;
  return value <= 10 ? value : value / 10;
};

const inferTags = (text: string): string[] => {
  const lower = text.toLowerCase();
  const tags = new Set<string>();

  if (/(skin|acne|texture|pores|glow)/.test(lower)) tags.add('skincare');
  if (/(sleep|hydration|diet|nutrition|exercise|lifestyle)/.test(lower)) tags.add('lifestyle');
  if (/(makeup|contour|highlight|brows|lash|styling)/.test(lower)) tags.add('styling');
  if (/(jaw|chin|nose|surgery|procedure|augmentation|orthodontic)/.test(lower)) tags.add('procedural');
  if (/(massage|lymphatic|facial yoga|mobility)/.test(lower)) tags.add('mobility');
  if (tags.size === 0) tags.add('general');

  return Array.from(tags);
};

const createStepFromAction = (action: TopAction, cadence: 'daily' | 'weekly' | 'monthly', index: number): PlaybookStep => {
  const sentences = action.action.split('.').map(part => part.trim()).filter(Boolean);
  const title = sentences.shift() ?? action.action;

  return {
    id: `${cadence}-${index}`,
    title,
    description: sentences.join('. '),
    cadence,
    effort: action.impact >= 1.0 ? 'high' : action.impact >= 0.6 ? 'medium' : 'low',
    impact: action.impact,
    tags: inferTags(action.action),
  };
};

export function buildAdaptivePlaybook(results: AnalysisResult): AdaptivePlaybook {
  // Deep clone to avoid any readonly/frozen object issues from React Router state
  const safeResults = JSON.parse(JSON.stringify(results)) as AnalysisResult;
  
  const baseline = normalizeScore(safeResults.abs);
  const shortTarget = normalizeScore(safeResults.shortTerm);
  const longTarget = normalizeScore(safeResults.longTerm);

  const primaryActions = safeResults.topActions.slice(0, 3).map((action, index) =>
    createStepFromAction(action, index === 0 ? 'daily' : index === 1 ? 'weekly' : 'weekly', index)
  );

  const shortTweaks = safeResults.shortTermTweaks.slice(0, 4).map((tweak, index) => ({
    id: `tweak-${index}`,
    title: tweak.split(':')[0] ?? tweak,
    description: tweak,
    cadence: 'weekly' as const,
    effort: 'medium' as const,
    impact: 0.4,
    tags: inferTags(tweak)
  }));

  const longTweaks = safeResults.longTermTweaks.slice(0, 4).map((tweak, index) => ({
    id: `long-${index}`,
    title: tweak.split(':')[0] ?? tweak,
    description: tweak,
    cadence: 'monthly' as const,
    effort: 'high' as const,
    impact: 0.8,
    tags: inferTags(tweak)
  }));

  const phases: PlaybookPhase[] = [
    {
      id: 'foundation',
      title: 'Foundation Sprint',
      timeframe: 'Week 1-2',
      focus: `Stabilize ${safeResults.weakLink.toLowerCase()} and capture quick wins`,
      expectedGain: Number((baseline + 0.3).toFixed(2)),
      steps: [...primaryActions.slice(0, 1), ...shortTweaks.slice(0, 2)]
    },
    {
      id: 'momentum',
      title: 'Momentum Builder',
      timeframe: 'Month 1-2',
      focus: `Compound gains to reach short-term target (${shortTarget.toFixed(1)}/10)`,
      expectedGain: Number(shortTarget.toFixed(2)),
      steps: [...primaryActions.slice(1), ...shortTweaks.slice(2)]
    },
    {
      id: 'transformation',
      title: 'Transformation Phase',
      timeframe: 'Month 3-6',
      focus: `Execute long-term plays for max potential (${longTarget.toFixed(1)}/10)`,
      expectedGain: Number(longTarget.toFixed(2)),
      steps: longTweaks
    }
  ];

  return {
    focusArea: safeResults.weakLink,
    baselineScore: Number(baseline.toFixed(2)),
    shortTermTarget: Number(shortTarget.toFixed(2)),
    longTermTarget: Number(longTarget.toFixed(2)),
    metrics: [
      {
        label: 'Overall Score',
        current: Number(baseline.toFixed(2)),
        target: Number(longTarget.toFixed(2)),
        unit: 'points'
      },
      {
        label: 'Percentile',
        current: safeResults.percentile,
        target: Math.min(safeResults.percentile + 20, 99),
        unit: 'percentile'
      },
      {
        label: 'Consistency Streak Goal',
        current: 0,
        target: 14,
        unit: 'streaks'
      }
    ],
    phases,
    recommendedCheckIns: [
      { label: 'Weekly selfie check-in', cadence: 'weekly' },
      { label: 'Biweekly habit review', cadence: 'biweekly' },
      { label: 'Monthly score refresh', cadence: 'monthly' }
    ]
  };
}

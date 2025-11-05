import { AnalysisResult, TopAction } from '../services/geminiService';
import { AdaptivePlaybook, PlaybookPhase, PlaybookStep } from '../types/playbook';
import { SignatureAnalysis } from '../types/signature';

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
  const actionStr = typeof action.action === 'string' ? action.action : String(action.action || 'Action');
  const sentences = actionStr.split('.').map(part => part.trim()).filter(Boolean);
  const title = sentences.shift() ?? actionStr;

  return {
    id: `${cadence}-${index}`,
    title,
    description: sentences.join('. '),
    cadence,
    effort: (action.impact || 0) >= 1.0 ? 'high' : (action.impact || 0) >= 0.6 ? 'medium' : 'low',
    impact: action.impact || 0,
    tags: inferTags(actionStr),
  };
};

export function buildAdaptivePlaybook(results: AnalysisResult): AdaptivePlaybook {
  // Deep clone to avoid any readonly/frozen object issues from React Router state
  const safeResults = JSON.parse(JSON.stringify(results)) as AnalysisResult;
  
  // Ensure arrays exist
  if (!Array.isArray(safeResults.topActions)) safeResults.topActions = [];
  if (!Array.isArray(safeResults.shortTermTweaks)) safeResults.shortTermTweaks = [];
  if (!Array.isArray(safeResults.longTermTweaks)) safeResults.longTermTweaks = [];
  
  const baseline = normalizeScore(safeResults.abs || 0);
  const shortTarget = normalizeScore(safeResults.shortTerm || 0);
  const longTarget = normalizeScore(safeResults.longTerm || 0);

  const primaryActions = safeResults.topActions.slice(0, 3).map((action, index) =>
    createStepFromAction(action, index === 0 ? 'daily' : index === 1 ? 'weekly' : 'weekly', index)
  );

  const shortTweaks = safeResults.shortTermTweaks.slice(0, 4).map((tweak, index) => {
    const tweakStr = typeof tweak === 'string' ? tweak : String(tweak || 'Improvement');
    return {
      id: `tweak-${index}`,
      title: tweakStr.split(':')[0] ?? tweakStr,
      description: tweakStr,
      cadence: 'weekly' as const,
      effort: 'medium' as const,
      impact: 0.4,
      tags: inferTags(tweakStr)
    };
  });

  const longTweaks = safeResults.longTermTweaks.slice(0, 4).map((tweak, index) => {
    const tweakStr = typeof tweak === 'string' ? tweak : String(tweak || 'Long-term goal');
    return {
      id: `long-${index}`,
      title: tweakStr.split(':')[0] ?? tweakStr,
      description: tweakStr,
      cadence: 'monthly' as const,
      effort: 'high' as const,
      impact: 0.8,
      tags: inferTags(tweakStr)
    };
  });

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

/**
 * Build an Adaptive Playbook from Signature Analysis
 * Creates enhancement-focused phases based on signature traits and enhancement opportunities
 */
export function buildAdaptivePlaybookFromSignature(signature: SignatureAnalysis): AdaptivePlaybook {
  const baselineScore = 7.5;  // Default baseline for signature analysis
  const shortTermTarget = 8.5;
  const longTermTarget = 9.5;

  // Ensure arrays exist
  const opportunities = Array.isArray(signature.enhancementOpportunities) ? signature.enhancementOpportunities : [];
  const traits = Array.isArray(signature.signatureTraits) ? signature.signatureTraits : [];

  // Create steps from enhancement opportunities
  const enhancementSteps: PlaybookStep[] = opportunities.map((enhancement, index) => {
    const enhancementStr = typeof enhancement === 'string' ? enhancement : String(enhancement || 'Enhancement');
    return {
      id: `enhancement-${index}`,
      title: enhancementStr.split(':')[0] ?? enhancementStr,
      description: enhancementStr,
      cadence: index < 2 ? 'weekly' : 'monthly' as const,
      effort: index < 2 ? 'medium' : 'high' as const,
      impact: 0.6,
      tags: inferTags(enhancementStr)
    };
  });

  // Create steps from signature traits to enhance
  const signatureSteps: PlaybookStep[] = traits.slice(0, 3).map((trait, index) => ({
    id: `signature-${index}`,
    title: `Enhance ${trait.name || 'Feature'}`,
    description: trait.description || 'Enhance this signature feature',
    cadence: 'weekly' as const,
    effort: 'low' as const,
    impact: 0.4,
    tags: ['enhancement', 'signature']
  }));

  const phases: PlaybookPhase[] = [
    {
      id: 'discovery',
      title: 'Discovery & Foundation',
      timeframe: 'Week 1-2',
      focus: `Understand your ${signature.aestheticArchetype} archetype and establish core routines`,
      expectedGain: 7.8,
      steps: [
        ...enhancementSteps.slice(0, 2),
        ...signatureSteps.slice(0, 1)
      ]
    },
    {
      id: 'enhancement',
      title: 'Signature Enhancement',
      timeframe: 'Month 1-3',
      focus: 'Implement targeted improvements while embracing your unique features',
      expectedGain: 8.5,
      steps: [
        ...enhancementSteps.slice(2, 5),
        ...signatureSteps.slice(1, 3)
      ]
    },
    {
      id: 'mastery',
      title: 'Signature Mastery',
      timeframe: 'Month 3-6',
      focus: 'Refine your signature style and achieve your aesthetic potential',
      expectedGain: 9.5,
      steps: enhancementSteps.slice(5, 8)
    }
  ];

  return {
    focusArea: signature.aestheticArchetype,
    baselineScore,
    shortTermTarget,
    longTermTarget,
    metrics: [
      {
        label: 'Signature Clarity',
        current: baselineScore,
        target: longTermTarget,
        unit: 'points'
      },
      {
        label: 'Enhancement Opportunities',
        current: signature.enhancementOpportunities.length,
        target: signature.enhancementOpportunities.length + 3,
        unit: 'points'
      },
      {
        label: 'Signature Traits',
        current: signature.signatureTraits.length,
        target: signature.signatureTraits.length + 2,
        unit: 'points'
      }
    ],
    phases,
    recommendedCheckIns: [
      { label: 'Weekly style check-in', cadence: 'weekly' },
      { label: 'Biweekly enhancement review', cadence: 'biweekly' },
      { label: 'Monthly signature refinement', cadence: 'monthly' }
    ]
  };
}

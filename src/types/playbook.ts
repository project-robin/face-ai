export type PlaybookPhaseId = 'foundation' | 'momentum' | 'transformation';

export interface PlaybookMetric {
  label: string;
  current: number;
  target: number;
  unit: 'points' | 'percentile' | 'streaks';
}

export interface PlaybookStep {
  id: string;
  title: string;
  description: string;
  cadence: 'daily' | 'weekly' | 'monthly';
  effort: 'low' | 'medium' | 'high';
  impact: number;
  tags: string[];
  resources?: Array<{ label: string; href: string }>;
}

export interface PlaybookPhase {
  id: PlaybookPhaseId;
  title: string;
  timeframe: string;
  focus: string;
  expectedGain: number;
  steps: PlaybookStep[];
}

export interface AdaptivePlaybook {
  focusArea: string;
  baselineScore: number;
  shortTermTarget: number;
  longTermTarget: number;
  metrics: PlaybookMetric[];
  phases: PlaybookPhase[];
  recommendedCheckIns: Array<{ label: string; cadence: 'weekly' | 'biweekly' | 'monthly' }>;
}

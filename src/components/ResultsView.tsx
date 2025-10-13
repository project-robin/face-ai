import { AnalysisResult } from '../services/geminiService';
import { InteractiveDashboard } from './dashboard/InteractiveDashboard';

interface ResultsViewProps {
  results: AnalysisResult;
  onReset: () => void;
}

export function ResultsView({ results, onReset }: ResultsViewProps) {
  return <InteractiveDashboard results={results} onReset={onReset} />;
}

import { TrendingUp, AlertTriangle, Award, Target, Clock, Heart, BookOpen, Flame } from 'lucide-react';
import { AnalysisResult } from '../services/geminiService';

interface ResultsViewProps {
  results: AnalysisResult;
  onReset: () => void;
}

export function ResultsView({ results, onReset }: ResultsViewProps) {
  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-blue-600';
    if (score >= 50) return 'text-gray-700';
    return 'text-gray-500';
  };

  const getScoreBg = (score: number) => {
    if (score >= 70) return 'bg-blue-600';
    if (score >= 50) return 'bg-blue-500';
    return 'bg-gray-400';
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">
          FACE│SCIENT v2 Analysis
        </h1>
        <button
          onClick={onReset}
          className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all"
        >
          New Analysis
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-center gap-2 mb-2">
            <Award className="w-5 h-5 text-blue-600" />
            <p className="text-xs font-medium text-gray-600">Academic Beauty Score</p>
          </div>
          <p className={`text-4xl font-bold ${getScoreColor(results.abs)}`}>
            {results.abs}
            <span className="text-lg text-gray-400">/100</span>
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {results.percentile}th percentile
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-5 h-5 text-blue-600" />
            <p className="text-xs font-medium text-gray-600">Short-term</p>
          </div>
          <p className={`text-4xl font-bold ${getScoreColor(results.shortTerm)}`}>
            {results.shortTerm}
            <span className="text-lg text-gray-400">/100</span>
          </p>
          <p className="text-xs text-gray-500 mt-1">Event appeal</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-center gap-2 mb-2">
            <Heart className="w-5 h-5 text-blue-600" />
            <p className="text-xs font-medium text-gray-600">Long-term</p>
          </div>
          <p className={`text-4xl font-bold ${getScoreColor(results.longTerm)}`}>
            {results.longTerm}
            <span className="text-lg text-gray-400">/100</span>
          </p>
          <p className="text-xs text-gray-500 mt-1">Dating appeal</p>
        </div>

        <div className="bg-gradient-to-br from-rose-500 to-pink-600 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-center gap-2 mb-2">
            <Flame className="w-5 h-5 text-white" />
            <p className="text-xs font-medium text-white/90">Sexual Appeal</p>
          </div>
          <p className="text-4xl font-bold text-white">
            {results.sexualAppeal}
            <span className="text-lg text-white/70">/100</span>
          </p>
          <p className="text-xs text-white/80 mt-1">Opposite gender</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border-2 border-orange-200 shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
            <p className="text-xs font-medium text-gray-600">Weak Link</p>
          </div>
          <p className="text-base font-bold text-gray-900 capitalize">
            {results.weakLink}
          </p>
          <p className={`text-2xl font-bold ${getScoreColor(results.weakLinkScore)} mt-1`}>
            {results.weakLinkScore}
            <span className="text-sm text-gray-400">/100</span>
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-bold text-gray-900">Top Leverage Actions</h2>
          <span className="text-xs text-gray-500">(no surgery)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {results.topActions.map((action, idx) => (
            <div key={idx} className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <span className="text-xs font-bold text-white bg-blue-600 px-2 py-1 rounded-lg">
                  #{idx + 1}
                </span>
                <span className="text-xs text-gray-700 flex items-center gap-1 font-medium">
                  <TrendingUp className="w-3 h-3 text-green-600" />
                  +{action.impact} pts
                </span>
              </div>
              <p className="text-sm text-gray-900 font-medium">{action.action}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-bold text-gray-900">Feature Analysis</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.features.map((feature, idx) => (
            <div key={idx} className="bg-white rounded-xl p-4 border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all">
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-sm font-bold text-gray-900">{feature.name}</h3>
                <div className="text-right">
                  <p className={`text-xl font-bold ${getScoreColor(feature.score)}`}>
                    {feature.score}
                  </p>
                  <p className="text-xs text-gray-500">z={feature.z.toFixed(2)}</p>
                </div>
              </div>

              <div className="h-2 bg-gray-200 rounded-full overflow-hidden mb-3">
                <div
                  className={`h-full ${getScoreBg(feature.score)} transition-all`}
                  style={{ width: `${feature.score}%` }}
                />
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <p className="text-gray-500 mb-1 font-medium">Measured:</p>
                  <p className="text-gray-700">{feature.measured}</p>
                </div>
                <div>
                  <p className="text-gray-500 mb-1 font-medium">Goldilocks:</p>
                  <p className="text-gray-700">{feature.goldilocks}</p>
                </div>
                <div>
                  <p className="text-gray-500 mb-1 font-medium">Harmony:</p>
                  <p className="text-gray-700">{feature.harmony}</p>
                </div>
                <div className="pt-2 border-t border-gray-200">
                  <p className="text-blue-600 font-semibold mb-1">Action:</p>
                  <p className="text-gray-900">{feature.leverage}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-gray-900">Short-term Event Tweaks</h2>
          </div>
          <ul className="space-y-2">
            {results.shortTermTweaks.map((tweak, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-blue-600 mt-0.5 font-bold">•</span>
                <span>{tweak}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg">
          <div className="flex items-center gap-2 mb-4">
            <Heart className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-gray-900">Long-term Dating Tweaks</h2>
          </div>
          <ul className="space-y-2">
            {results.longTermTweaks.map((tweak, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-blue-600 mt-0.5 font-bold">•</span>
                <span>{tweak}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg">
        <div className="flex items-center gap-2 mb-3">
          <BookOpen className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-bold text-gray-900">Scientific Citations</h3>
        </div>
        <div className="space-y-1">
          {results.citations.map((citation, idx) => (
            <p key={idx} className="text-xs text-gray-600">
              {citation}
            </p>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-xs text-gray-700">
            <span className="text-blue-600 font-semibold">Uncertainty:</span> {results.uncertainty}
          </p>
        </div>
      </div>
    </div>
  );
}

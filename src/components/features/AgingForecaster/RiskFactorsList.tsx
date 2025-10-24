import { motion } from 'framer-motion';
import { AlertTriangle, Target } from 'lucide-react';

interface RiskFactorsListProps {
  riskFactors: string[];
}

const RISK_CATEGORIES = {
  'UV Damage': { icon: '☀️', color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100' },
  'Collagen Loss': { icon: '🧬', color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100' },
  'Oxidative Stress': { icon: '⚡', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' },
  'Glycation': { icon: '🍬', color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-100' },
  'Inflammation': { icon: '🔥', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' },
  'Dehydration': { icon: '💧', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' }
};

export function RiskFactorsList({ riskFactors }: RiskFactorsListProps) {
  const getRiskCategory = (factor: string) => {
    // Simple categorization based on keywords
    const lower = factor.toLowerCase();
    if (lower.includes('uv') || lower.includes('sun')) return 'UV Damage';
    if (lower.includes('collagen')) return 'Collagen Loss';
    if (lower.includes('oxidative') || lower.includes('free radical')) return 'Oxidative Stress';
    if (lower.includes('sugar') || lower.includes('glucose')) return 'Glycation';
    if (lower.includes('inflammation') || lower.includes('inflammatory')) return 'Inflammation';
    if (lower.includes('hydration') || lower.includes('moisture')) return 'Dehydration';
    return 'General';
  };

  const getRiskLevel = (factor: string) => {
    const lower = factor.toLowerCase();
    if (lower.includes('high') || lower.includes('severe') || lower.includes('significant')) return 'high';
    if (lower.includes('moderate') || lower.includes('medium')) return 'medium';
    return 'low';
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'high': return 'text-red-600 bg-red-50 border-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-100';
      case 'low': return 'text-green-600 bg-green-50 border-green-100';
      default: return 'text-neutral-600 bg-neutral-50 border-neutral-100';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="feature-card-glass p-6"
    >
      <div className="flex items-center gap-2 mb-6">
        <AlertTriangle className="w-5 h-5 text-orange-600" />
        <h3 className="text-h3 font-normal text-black">Risk Factors</h3>
      </div>

      {riskFactors.length > 0 ? (
        <div className="space-y-4">
          {riskFactors.map((factor, idx) => {
            const category = getRiskCategory(factor);
            const riskLevel = getRiskLevel(factor);
            const categoryConfig = RISK_CATEGORIES[category as keyof typeof RISK_CATEGORIES] ||
                                 { icon: '⚠️', color: 'text-neutral-600', bg: 'bg-neutral-50', border: 'border-neutral-100' };

            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className={`p-4 rounded-lg border ${categoryConfig.bg} ${categoryConfig.border}`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-lg">{categoryConfig.icon}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-sm font-medium ${categoryConfig.color}`}>
                        {category}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRiskColor(riskLevel)}`}>
                        {riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1)} Risk
                      </span>
                    </div>
                    <p className="text-sm text-neutral-700">{factor}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8">
          <Target className="w-12 h-12 text-green-300 mx-auto mb-4" />
          <p className="text-neutral-600">No significant risk factors identified</p>
          <p className="text-sm text-neutral-500 mt-1">Continue with your current routine!</p>
        </div>
      )}

      <div className="mt-6 pt-6 border-t border-gray-200">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="bg-red-50 rounded-lg p-3 border border-red-100">
            <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">High Risk</p>
            <p className="text-lg font-normal text-red-600">
              {riskFactors.filter(f => getRiskLevel(f) === 'high').length}
            </p>
          </div>
          <div className="bg-yellow-50 rounded-lg p-3 border border-yellow-100">
            <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Medium Risk</p>
            <p className="text-lg font-normal text-yellow-600">
              {riskFactors.filter(f => getRiskLevel(f) === 'medium').length}
            </p>
          </div>
          <div className="bg-green-50 rounded-lg p-3 border border-green-100">
            <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Low Risk</p>
            <p className="text-lg font-normal text-green-600">
              {riskFactors.filter(f => getRiskLevel(f) === 'low').length}
            </p>
          </div>
          <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
            <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Total Factors</p>
            <p className="text-lg font-normal text-blue-600">
              {riskFactors.length}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

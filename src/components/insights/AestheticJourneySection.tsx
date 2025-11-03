import { motion } from 'framer-motion';
import { TrendingUp, Sparkles, Target, Zap } from 'lucide-react';
import { AnalysisResult } from '../../services/geminiService';
import { SignatureAnalysis } from '../../types/signature';

interface AestheticJourneySectionProps {
  results?: AnalysisResult | null;
  signatureAnalysis?: SignatureAnalysis | null;
}

export function AestheticJourneySection({ results, signatureAnalysis }: AestheticJourneySectionProps) {
  // If it's signature analysis, show the celebratory version
  if (signatureAnalysis) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-7xl mx-auto px-6 py-6"
      >
        <div className="card-muse p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
              <TrendingUp className="w-6 h-6 text-sage-100" />
            </div>
            <div>
              <h2 className="text-2xl font-normal text-black tracking-tight">Your Aesthetic Journey</h2>
              <p className="text-sm text-neutral-600">Celebrating your unique signature beauty</p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Discovery Phase */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="card-muse p-6"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
                  <Sparkles className="w-4 h-4 text-sage-100" />
                </div>
                <h3 className="text-lg font-normal text-black">Discovery</h3>
              </div>
              <p className="text-sm text-black mb-3 font-normal">
                {signatureAnalysis.aestheticArchetype}
              </p>
              <p className="text-xs text-neutral-600">
                {signatureAnalysis.archetypeDescription.substring(0, 120)}...
              </p>
            </motion.div>

            {/* Enhancement Phase */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="card-muse p-6"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
                  <TrendingUp className="w-4 h-4 text-sage-100" />
                </div>
                <h3 className="text-lg font-normal text-black">Enhancement</h3>
              </div>
              <p className="text-sm text-black mb-3 font-normal">
                {signatureAnalysis.enhancementOpportunities.length} Opportunities
              </p>
              <p className="text-xs text-neutral-600">
                Unlock your potential with personalized recommendations tailored to your unique features.
              </p>
            </motion.div>

            {/* Transformation Phase */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="card-muse p-6"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
                  <Zap className="w-4 h-4 text-sage-100" />
                </div>
                <h3 className="text-lg font-normal text-black">Glow Up</h3>
              </div>
              <p className="text-sm text-black mb-3 font-normal">
                {signatureAnalysis.signatureTraits.length} Signature Traits
              </p>
              <p className="text-xs text-neutral-600">
                Embrace your distinctive features and amplify your natural beauty with confidence.
              </p>
            </motion.div>
          </div>
        </div>
      </motion.section>
    );
  }

  // Legacy analysis version
  if (!results) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-6 py-6"
    >
      <div className="card-muse p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
            <TrendingUp className="w-6 h-6 text-sage-100" />
          </div>
          <div>
            <h2 className="text-2xl font-normal text-black tracking-tight">Your Aesthetic Journey</h2>
            <p className="text-sm text-neutral-600">Strategic path to aesthetic excellence</p>
          </div>
        </div>

        <div className="grid md:grid-cols-4 gap-6">
          {/* Current State */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="card-muse p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
                <Target className="w-4 h-4 text-sage-100" />
              </div>
              <h3 className="text-lg font-normal text-black">Current State</h3>
            </div>
            <p className="text-3xl font-normal text-black mb-2">{(results.abs / 10).toFixed(1)}/10</p>
            <p className="text-xs text-neutral-600">Baseline assessment</p>
          </motion.div>

          {/* Short-term Goals */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="card-muse p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
                <TrendingUp className="w-4 h-4 text-sage-100" />
              </div>
              <h3 className="text-lg font-normal text-black">Short-term</h3>
            </div>
            <p className="text-3xl font-normal text-black mb-2">{(results.shortTerm / 10).toFixed(1)}/10</p>
            <p className="text-xs text-neutral-600">3-6 months target</p>
          </motion.div>

          {/* Long-term Vision */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="card-muse p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
                <Sparkles className="w-4 h-4 text-sage-100" />
              </div>
              <h3 className="text-lg font-normal text-black">Long-term</h3>
            </div>
            <p className="text-3xl font-normal text-black mb-2">{(results.longTerm / 10).toFixed(1)}/10</p>
            <p className="text-xs text-neutral-600">6-12+ months potential</p>
          </motion.div>

          {/* Improvement Potential */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="card-muse p-6 bg-sage-50"
          >
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-white flex items-center justify-center rounded-sm border border-gray-300">
                <Zap className="w-4 h-4 text-sage-100" />
              </div>
              <h3 className="text-lg font-normal text-black">Potential</h3>
            </div>
            <p className="text-3xl font-normal text-black mb-2">
              +{((results.longTerm - results.abs) / 10).toFixed(1)}
            </p>
            <p className="text-xs text-neutral-600">Point improvement</p>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
}

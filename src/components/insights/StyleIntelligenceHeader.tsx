import { motion } from 'framer-motion';
import { Sparkles, Zap, Palette, Scissors, Droplet } from 'lucide-react';
import { SignatureAnalysis } from '../../types/signature';
import type { DemographicDetection } from '../../services/demographicsService';
import { resolveFaceShape } from '../../utils/faceShapeResolver';

interface StyleIntelligenceHeaderProps {
  signature: SignatureAnalysis | null;
  demographics: DemographicDetection | null;
}

export function StyleIntelligenceHeader({ signature, demographics }: StyleIntelligenceHeaderProps) {
  if (!signature) return null;

  // Use centralized face shape resolver for consistency
  const resolvedFaceShape = resolveFaceShape({
    demographics: demographics ?? undefined,
    signature: signature ?? undefined,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Hero Style DNA Card */}
      <div className="glass-card p-6 md:p-8">
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
                <Sparkles className="w-5 h-5 text-sage-100" />
              </div>
              <h2 className="text-2xl md:text-3xl font-normal text-black">Your Style DNA</h2>
            </div>
            <p className="text-xl md:text-2xl text-black font-normal mb-2">
              {signature.aestheticArchetype}
            </p>
            <p className="text-sm text-neutral-600 max-w-2xl">
              {signature.archetypeDescription.substring(0, 150)}...
            </p>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Face Shape */}
          <div className="glass-card-sage p-4">
            <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Face Shape</p>
            <p className="text-lg font-normal text-black capitalize">
              {resolvedFaceShape.faceShape || 'Not detected'}
            </p>
          </div>

          {/* Skin Tone */}
          <div className="glass-card-sage p-4">
            <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Skin Tone</p>
            <p className="text-lg font-normal text-black">
              {demographics?.skinType || 'Warm'}
            </p>
          </div>

          {/* Undertone */}
          <div className="glass-card-sage p-4">
            <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Undertone</p>
            <p className="text-lg font-normal text-black capitalize">
              {signature.colorPalette.skinUndertone}
            </p>
          </div>

          {/* Metal Tone */}
          <div className="glass-card-sage p-4">
            <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Best Metal</p>
            <p className="text-lg font-normal text-black capitalize">
              {(signature.colorPalette as any).metalTones?.[0] || signature.colorPalette.metallics || 'Gold'}
            </p>
          </div>
        </div>
      </div>

      {/* 3 Style Upgrades Card */}
      <div className="glass-card-sage p-6 md:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-white flex items-center justify-center rounded-sm border border-gray-300">
            <Zap className="w-5 h-5 text-sage-100" />
          </div>
          <div>
            <h3 className="text-xl md:text-2xl font-normal text-black">3 Style Upgrades for You</h3>
            <p className="text-sm text-neutral-600">Instant improvements you can make today</p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Colors */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="card-muse p-5"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-sage-50 rounded-sm flex items-center justify-center border border-gray-300">
                <Palette className="w-4 h-4 text-sage-100" />
              </div>
              <h4 className="text-base font-normal text-black">Wear These Colors</h4>
            </div>
            
            <div className="flex gap-2 mb-3">
              {signature.colorPalette.bestColors.slice(0, 5).map((color, idx) => (
                <div
                  key={idx}
                  className="w-8 h-8 rounded-sm border border-gray-300 shadow-sm"
                  style={{ backgroundColor: color.hex }}
                  title={color.name}
                />
              ))}
            </div>
            
            <p className="text-xs text-neutral-600 mb-2">
              {signature.colorPalette.bestColors.slice(0, 3).map(c => c.name).join(', ')}
            </p>
            <p className="text-xs text-sage-100 font-medium">
              +15% perceived attractiveness
            </p>
          </motion.div>

          {/* Hairstyle */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="card-muse p-5"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-sage-50 rounded-sm flex items-center justify-center border border-gray-300">
                <Scissors className="w-4 h-4 text-sage-100" />
              </div>
              <h4 className="text-base font-normal text-black">Perfect Hairstyle</h4>
            </div>
            
            <p className="text-sm font-medium text-black mb-2">
              {signature.styleRecommendations.hairstyles[0]?.name || 'Textured Crop'}
            </p>
            
            <p className="text-xs text-neutral-600 mb-2">
              {signature.styleRecommendations.hairstyles[0]?.description?.substring(0, 80) || 
               'Frames your face shape perfectly'}
            </p>
            <p className="text-xs text-sage-100 font-medium">
              +20% confidence boost
            </p>
          </motion.div>

          {/* Grooming */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="card-muse p-5"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-sage-50 rounded-sm flex items-center justify-center border border-gray-300">
                <Droplet className="w-4 h-4 text-sage-100" />
              </div>
              <h4 className="text-base font-normal text-black">Grooming Focus</h4>
            </div>
            
            <p className="text-sm font-medium text-black mb-2">
              {signature.enhancementOpportunities[0]?.category || 'Skincare Routine'}
            </p>
            
            <p className="text-xs text-neutral-600 mb-2">
              {signature.enhancementOpportunities[0]?.goal?.substring(0, 80) || 
               signature.styleRecommendations.grooming[0]?.substring(0, 80) ||
               'Eye cream with caffeine for under-eye care'}
            </p>
            <p className="text-xs text-sage-100 font-medium">
              Instant freshness
            </p>
          </motion.div>
        </div>
      </div>

      {/* Power Features */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
            <Sparkles className="w-4 h-4 text-sage-100" />
          </div>
          <h3 className="text-lg font-normal text-black">Your Power Features</h3>
        </div>
        
        <div className="grid md:grid-cols-3 gap-4">
          {signature.signatureTraits.slice(0, 3).map((trait, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <div className="w-6 h-6 bg-sage-50 rounded-sm flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs">⭐</span>
              </div>
              <div>
                <p className="text-sm font-medium text-black mb-1">{trait.feature}</p>
                <p className="text-xs text-neutral-600">
                  {trait.description.substring(0, 100)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

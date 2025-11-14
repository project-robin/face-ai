import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Zap, Palette, Scissors, Droplet, ChevronDown } from 'lucide-react';
import { SignatureAnalysis, ColorPalette } from '../../types/signature';
import type { DemographicDetection } from '../../services/demographicsService';
import { resolveFaceShape } from '../../utils/faceShapeResolver';
import { ColorPaletteCard } from '../SignatureResults/ColorPaletteCard';

interface StyleIntelligenceHeaderProps {
  signature: SignatureAnalysis | null;
  demographics: DemographicDetection | null;
  reportId?: string;
  onAnalysisComplete?: (data: unknown) => void;
  styleRecommendationResult?: unknown;
}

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

const HAIR_TYPE_LABELS: Record<string, string> = {
  straight: 'Straight',
  wavy: 'Wavy',
  curly: 'Curly',
  coily: 'Coily',
  shaved: 'Shaved',
  bald: 'Bald',
  covered: 'Covered',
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

function formatDetectionValue(value: string | null | undefined, lookup: Record<string, string>, fallback = 'Not detected') {
  if (!value) return fallback;
  return lookup[value] || value.replace(/[-_]/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
}

function titleCase(value: string | null | undefined, fallback = 'Not detected') {
  if (!value) return fallback;
  return value
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase())
    .trim();
}

interface QuickStatProps {
  label: string;
  value: string;
}

function QuickStat({ label, value }: QuickStatProps) {
  return (
    <div className="glass-card-sage p-4">
      <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">{label}</p>
      <p className="text-lg font-normal text-black">{value}</p>
    </div>
  );
}

export function StyleIntelligenceHeader({ signature, demographics }: StyleIntelligenceHeaderProps) {
  const [showColorPalette, setShowColorPalette] = useState(false);

  if (!signature) return null;

  // Use centralized face shape resolver for consistency
  const resolvedFaceShape = resolveFaceShape({
    demographics: demographics ?? undefined,
    signature: signature ?? undefined,
  });

  const ethnicityLabel = formatDetectionValue(demographics?.ethnicity, ETHNICITY_LABELS);
  const hairTypeLabel = formatDetectionValue(demographics?.hairType, HAIR_TYPE_LABELS);
  const skinTypeLabel = formatDetectionValue(demographics?.skinType, SKIN_TYPE_LABELS, 'Warm');
  const faceShapeLabel = titleCase(resolvedFaceShape.faceShape);
  const undertoneLabel = titleCase(signature.colorPalette.skinUndertone, 'Not detected');
  const extendedPalette = signature.colorPalette as ColorPalette & { metalTones?: string[] };
  const bestMetal = extendedPalette.metalTones?.[0] ?? signature.colorPalette.metallics ?? 'Gold';
  
  // Map Fitzpatrick type to approximate skin color hex values
  const fitzpatrickColorMap: Record<string, string> = {
    'i': '#F5D4C1',    // Very fair
    'ii': '#EAC5A9',   // Fair
    'iii': '#D5A57A',  // Medium fair
    'iv': '#C58C6B',   // Medium
    'v': '#9D6B53',    // Medium dark
    'vi': '#6F4E37',   // Dark
  };
  const skinColorHex = (demographics as any)?.skinColorHex || 
                       (demographics?.fitzpatrickType ? fitzpatrickColorMap[demographics.fitzpatrickType] : null);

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
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          <QuickStat label="Face Shape" value={faceShapeLabel} />
          <QuickStat label="Ethnicity" value={ethnicityLabel} />
          {skinColorHex ? (
            <div className="glass-card-sage p-4">
              <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Skin Color</p>
              <div className="flex items-center gap-2">
                <div 
                  className="w-6 h-6 rounded-sm border-2 border-gray-300 shadow-sm" 
                  style={{ backgroundColor: skinColorHex }}
                  title={skinColorHex}
                />
                <p className="text-sm font-normal text-black">{skinColorHex}</p>
              </div>
            </div>
          ) : (
            <QuickStat label="Hair Type" value={hairTypeLabel} />
          )}
          <QuickStat label="Skin Type" value={skinTypeLabel} />
          <QuickStat label="Undertone" value={undertoneLabel} />
          <QuickStat label="Best Metal" value={titleCase(bestMetal)} />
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Colors */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            onClick={() => setShowColorPalette(prev => !prev)}
            aria-expanded={showColorPalette}
            className={`card-muse p-5 text-left w-full transition-colors ${showColorPalette ? 'ring-1 ring-sage-100' : ''}`}
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-sage-50 rounded-sm flex items-center justify-center border border-gray-300">
                  <Palette className="w-4 h-4 text-sage-100" />
                </div>
                <h4 className="text-base font-normal text-black">Wear These Colors</h4>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-neutral-500 transition-transform ${showColorPalette ? 'rotate-180' : ''}`}
              />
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
            <p className="text-xs text-sage-100 font-medium flex items-center gap-1">
              +15% perceived attractiveness
            </p>
            <p className="text-[11px] text-neutral-500 mt-2">Tap to view your full palette</p>
          </motion.button>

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

      {showColorPalette && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-5"
        >
          <ColorPaletteCard palette={signature.colorPalette} />
        </motion.div>
      )}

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

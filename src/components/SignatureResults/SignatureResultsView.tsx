import { motion } from 'framer-motion';
import { Sparkles, Heart, Palette, TrendingUp } from 'lucide-react';
import { SignatureAnalysis } from '../../types/signature';
import { ColorPaletteCard } from './ColorPaletteCard';
import { SignatureTraitCard } from './SignatureTraitCard';
import { ArchetypeShowcase } from './ArchetypeShowcase';
import { StyleGuide } from './StyleGuide';
import { EnhancementCard } from './EnhancementCard';

interface SignatureResultsViewProps {
  analysis: SignatureAnalysis;
  userImage: string;
}

export function SignatureResultsView({ analysis, userImage }: SignatureResultsViewProps) {
  return (
    <div className="min-h-screen bg-liquid p-4 md:p-8 relative z-10">
      <div className="max-w-6xl mx-auto space-y-8 relative z-10">

        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-6"
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 glass-card-sage"
          >
            <div className="w-5 h-5 bg-sage-100 rounded-full"></div>
            <span className="text-sm font-normal text-black">Your Signature Analysis</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-5xl md:text-6xl lg:text-7xl font-normal text-black tracking-tight"
          >
            Discover Your Unique
            <span className="block text-black">
              Aesthetic
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-lg md:text-xl text-neutral-600 max-w-3xl mx-auto leading-relaxed"
          >
            {analysis.confidenceBoost}
          </motion.p>
        </motion.div>

        {/* Archetype Showcase */}
        <ArchetypeShowcase
          archetype={analysis.aestheticArchetype}
          description={analysis.archetypeDescription}
          celebInspirations={analysis.celebInspirations}
        />

        {/* Signature Traits Grid */}
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 md:w-6 md:h-6 text-sage-100" />
            <h2 className="text-xl md:text-2xl font-normal text-black tracking-tight">Your Signature Features</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {analysis.signatureTraits.map((trait, idx) => (
              <SignatureTraitCard key={idx} trait={trait} />
            ))}
          </div>
        </section>

        {/* Color Palette */}
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 md:w-6 md:h-6 text-sage-100" />
            <h2 className="text-xl md:text-2xl font-normal text-black tracking-tight">Your Perfect Colors</h2>
          </div>

          <ColorPaletteCard palette={analysis.colorPalette} />
        </section>

        {/* Enhancement Opportunities */}
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 md:w-6 md:h-6 text-sage-100" />
            <h2 className="text-xl md:text-2xl font-normal text-black tracking-tight">Unlock Your Potential</h2>
          </div>

          <div className="space-y-3">
            {analysis.enhancementOpportunities.map((enhancement, idx) => (
              <EnhancementCard key={idx} enhancement={enhancement} />
            ))}
          </div>
        </section>

        {/* Style Guide */}
        <StyleGuide
          recommendations={analysis.styleRecommendations}
          archetype={analysis.aestheticArchetype}
        />

      </div>
    </div>
  );
}

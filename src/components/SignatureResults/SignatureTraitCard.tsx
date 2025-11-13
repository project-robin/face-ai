import { motion } from 'framer-motion';
import { SignatureTrait } from '../../types/signature';

interface SignatureTraitCardProps {
  trait: SignatureTrait;
}

export function SignatureTraitCard({ trait }: SignatureTraitCardProps) {
  const rarityConfig = {
    common: { color: 'glass-card', label: 'Classic Feature' },
    unique: { color: 'glass-card-sage', label: 'Distinctive' },
    rare: { color: 'glass-card-sage', label: 'Rare Beauty ✨' }
  };

  const config = rarityConfig[trait.rarity];

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      className="glass-card p-4 sm:p-5 lg:p-6 relative group hover:shadow-lg transition-all duration-300"
    >
      {/* Rarity Badge */}
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        className={`inline-block px-3 py-1 text-[11px] font-normal mb-3 sm:mb-4 ${config.color}`}
      >
        {config.label}
      </motion.div>

      {/* Feature Name */}
      <h3 className="text-lg sm:text-xl font-normal text-black mb-2 sm:mb-3 group-hover:text-black/90 transition-colors">
        {trait.feature}
      </h3>

      {/* Description */}
      <p className="text-sm sm:text-base text-neutral-600 mb-3 sm:mb-4 leading-relaxed">
        {trait.description}
      </p>

      {/* Vibe */}
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="glass-card-sage p-3 sm:p-4 mb-3 sm:mb-4"
      >
        <p className="text-sm font-normal text-black leading-relaxed">
          {trait.vibe}
        </p>
      </motion.div>

      {/* Celebrity Matches */}
      {trait.celebMatches.length > 0 && (
        <div className="mb-4">
          <p className="text-[11px] font-normal text-neutral-600 mb-1.5">Similar to:</p>
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {trait.celebMatches.map((celeb, idx) => (
              <motion.span
                key={celeb}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ scale: 1.05, y: -2 }}
                className="text-[11px] px-2.5 py-1 glass-card text-neutral-600 cursor-default"
              >
                {celeb}
              </motion.span>
            ))}
          </div>
        </div>
      )}

      {/* Style Impact */}
      <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-gray-300">
        <p className="text-sm text-neutral-600 leading-relaxed">
          <span className="font-normal text-black">Style Impact:</span> {trait.styleImpact}
        </p>
      </div>
    </motion.div>
  );
}

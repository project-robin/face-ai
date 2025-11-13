import { ColorPalette } from '../../types/signature';
import { motion } from 'framer-motion';

interface ColorPaletteCardProps {
  palette: ColorPalette;
}

export function ColorPaletteCard({ palette }: ColorPaletteCardProps) {
  return (
    <div className="glass-card p-4 sm:p-6 md:p-8 relative">
      <div className="grid gap-6 md:grid-cols-2 md:gap-8">

        {/* Best Colors */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h3 className="text-xl font-normal text-black mb-4 flex items-center gap-2">
            <div className="w-6 h-6 bg-sage-100 rounded-full"></div>
            Colors That Make You Glow
          </h3>
          <div className="grid grid-cols-4 gap-3 sm:gap-4">
            {palette.bestColors.map((color, idx) => (
              <motion.div
                key={color.hex}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + idx * 0.05 }}
                whileHover={{ scale: 1.1, y: -5 }}
                className="space-y-3"
              >
                <div
                  className="w-full aspect-square rounded-sm ring-2 ring-white glass-card transition-all duration-300"
                  style={{ backgroundColor: color.hex }}
                />
                <p className="text-xs text-center text-neutral-600 font-normal">{color.name}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Avoid Colors */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h3 className="text-xl font-normal text-black mb-4 flex items-center gap-2">
            <div className="w-6 h-6 bg-sage-200 rounded-full"></div>
            Colors to Skip
          </h3>
          <div className="grid grid-cols-4 gap-3 sm:gap-4">
            {palette.avoidColors.map((color, idx) => (
              <motion.div
                key={color.hex}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 0.6, scale: 1 }}
                transition={{ delay: 0.4 + idx * 0.05 }}
                className="space-y-3"
              >
                <div
                  className="w-full aspect-square rounded-sm shadow-md ring-2 ring-gray-300"
                  style={{ backgroundColor: color.hex }}
                />
                <p className="text-xs text-center text-neutral-600 font-normal">{color.name}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

      </div>

      {/* Undertone Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-6 sm:mt-8 p-4 sm:p-6 glass-card-sage"
      >
        <p className="text-sm md:text-base text-black text-center">
          <span className="font-normal text-black">Your undertone:</span>{' '}
          <span className="capitalize font-normal">{palette.skinUndertone}</span>
          <span className="mx-2 text-neutral-600">•</span>
          <span className="font-normal text-black">Seasonal palette:</span>{' '}
          <span className="capitalize font-normal text-sage-100">{palette.seasonalPalette}</span>
          <span className="mx-2 text-neutral-600">•</span>
          <span className="font-normal text-black">Best metallics:</span>{' '}
          <span className="capitalize font-normal">{palette.metallics}</span>
        </p>
      </motion.div>
    </div>
  );
}

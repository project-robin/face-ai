import { StyleRecommendations } from '../../types/signature';
import { motion } from 'framer-motion';

interface StyleGuideProps {
  recommendations: StyleRecommendations;
  archetype: string;
}

export function StyleGuide({ recommendations, archetype }: StyleGuideProps) {
  return (
    <div className="glass-card p-6 md:p-8 space-y-8 md:space-y-10 relative">
      <div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6 md:mb-8"
        >
          <div className="flex items-center gap-3 mb-3 md:mb-4">
            <div className="w-10 h-10 md:w-12 md:h-12 bg-sage-50 rounded-full flex items-center justify-center">
              <div className="w-6 h-6 md:w-7 md:h-7 bg-sage-100 rounded-full"></div>
            </div>
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-normal text-black tracking-tight">
              Your Personal Style Guide
            </h2>
          </div>
          <p className="text-sm md:text-base text-neutral-600 leading-relaxed">
            Curated recommendations based on your{' '}
            <span className="font-normal text-black">
              {archetype}
            </span>{' '}
            aesthetic
          </p>
        </motion.div>

        {/* Hairstyle Recommendations */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-4"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 md:w-10 md:h-10 bg-sage-50 rounded-full flex items-center justify-center flex-shrink-0">
              <div className="w-5 h-5 md:w-6 md:h-6 bg-sage-100 rounded-full"></div>
            </div>
            <h3 className="text-lg md:text-xl font-normal text-black tracking-tight">
              Hairstyles That Complement Your Face
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
            {recommendations.hairstyles.map((style, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 + idx * 0.1 }}
                whileHover={{ y: -2 }}
                className="p-4 md:p-5 glass-card-sage transition-all duration-300"
              >
                <p className="font-normal text-black mb-2 text-base md:text-lg">{style.name}</p>
                <p className="text-xs md:text-sm text-neutral-600 leading-relaxed">{style.reason}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Grooming */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-4"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 md:w-10 md:h-10 bg-sage-50 rounded-full flex items-center justify-center flex-shrink-0">
              <div className="w-5 h-5 md:w-6 md:h-6 bg-sage-100 rounded-full"></div>
            </div>
            <h3 className="text-lg md:text-xl font-normal text-black tracking-tight">
              Grooming Essentials
            </h3>
          </div>
          <div className="glass-card-sage p-5 md:p-6">
            <ul className="space-y-2 md:space-y-3">
              {recommendations.grooming.map((tip, idx) => (
                <motion.li
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + idx * 0.05 }}
                  className="flex items-start gap-2 md:gap-3"
                >
                  <span className="text-sage-100 text-base md:text-lg flex-shrink-0 mt-0.5">✓</span>
                  <span className="text-xs md:text-sm text-black leading-relaxed">
                    {tip}
                  </span>
                </motion.li>
              ))}
            </ul>
          </div>
        </motion.section>

        {/* Clothing Styles */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="space-y-4"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 md:w-10 md:h-10 bg-sage-50 rounded-full flex items-center justify-center flex-shrink-0">
              <div className="w-5 h-5 md:w-6 md:h-6 bg-sage-100 rounded-full"></div>
            </div>
            <h3 className="text-lg md:text-xl font-normal text-black tracking-tight">
              Clothing Styles for Your Features
            </h3>
          </div>
          <div className="space-y-4">
            <div className="glass-card p-4 md:p-5">
              <p className="text-xs md:text-sm font-normal text-neutral-500 uppercase tracking-wider mb-3">Necklines</p>
              <div className="flex flex-wrap gap-2 md:gap-3">
                {recommendations.clothingStyles.necklines.map((style, idx) => (
                  <motion.span
                    key={style}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6 + idx * 0.05 }}
                    whileHover={{ scale: 1.05, y: -1 }}
                    className="px-3 py-1.5 md:px-4 md:py-2 glass-card-sage text-xs md:text-sm text-black transition-all cursor-default"
                  >
                    {style}
                  </motion.span>
                ))}
              </div>
            </div>

            <div className="glass-card p-4 md:p-5">
              <p className="text-xs md:text-sm font-normal text-neutral-500 uppercase tracking-wider mb-3">Patterns</p>
              <div className="flex flex-wrap gap-2 md:gap-3">
                {recommendations.clothingStyles.patterns.map((pattern, idx) => (
                  <motion.span
                    key={pattern}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.7 + idx * 0.05 }}
                    whileHover={{ scale: 1.05, y: -1 }}
                    className="px-3 py-1.5 md:px-4 md:py-2 glass-card-sage text-xs md:text-sm text-black transition-all cursor-default"
                  >
                    {pattern}
                  </motion.span>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Accessories */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="space-y-4"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 md:w-10 md:h-10 bg-sage-50 rounded-full flex items-center justify-center flex-shrink-0">
              <div className="w-5 h-5 md:w-6 md:h-6 bg-sage-100 rounded-full"></div>
            </div>
            <h3 className="text-lg md:text-xl font-normal text-black tracking-tight">
              Accessories That Work
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            {recommendations.accessories.map((acc, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + idx * 0.1 }}
                whileHover={{ y: -2 }}
                className="flex items-start gap-3 md:gap-4 p-4 md:p-5 glass-card-sage transition-all duration-300"
              >
                <div className="w-10 h-10 md:w-12 md:h-12 bg-sage-50 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-xl md:text-2xl">{acc.icon}</span>
                </div>
                <div className="flex-1">
                  <p className="font-normal text-black text-base md:text-lg mb-1">{acc.type}</p>
                  <p className="text-xs md:text-sm text-neutral-600 leading-relaxed">{acc.recommendation}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>
      </div>
    </div>
  );
}

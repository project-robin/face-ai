import { motion } from 'framer-motion';

interface ArchetypeShowcaseProps {
  archetype: string;
  description: string;
}

export function ArchetypeShowcase({ archetype, description }: ArchetypeShowcaseProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-8 md:p-12 relative"
    >
      <div className="text-center space-y-6">
        <motion.div
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2 }}
          className="inline-flex items-center gap-2 px-4 py-2 glass-card-sage"
        >
          <div className="w-5 h-5 bg-sage-100 rounded-full"></div>
          <span className="text-sm font-normal text-black">Your Aesthetic Archetype</span>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-4xl md:text-5xl lg:text-6xl font-normal text-black tracking-tight"
        >
          {archetype}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-lg md:text-xl text-neutral-600 max-w-3xl mx-auto leading-relaxed"
        >
          {description}
        </motion.p>
      </div>
    </motion.div>
  );
}

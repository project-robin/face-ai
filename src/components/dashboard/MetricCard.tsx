import { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon?: LucideIcon;
  color: string;
  trend?: string;
  delay?: number;
}

export function MetricCard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  color, 
  trend,
  delay = 0 
}: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className="glass-card p-3 sm:p-4 md:p-6"
    >
      <div className="flex items-start justify-between mb-2 sm:mb-3">
        <div className="flex-1">
          <p className="text-neutral-500 text-[10px] sm:text-xs font-normal uppercase tracking-wider">
            {title}
          </p>
          <h3 className="text-xl sm:text-2xl md:text-h2 font-normal mt-1 sm:mt-2" style={{ color }}>
            {value}
          </h3>
          <p className="text-neutral-600 text-[10px] sm:text-xs mt-0.5 sm:mt-1">{subtitle}</p>
          {trend && (
            <p className="text-[10px] sm:text-xs text-neutral-500 mt-1 sm:mt-2">{trend}</p>
          )}
        </div>
        {Icon && <Icon size={24} style={{ color }} className="opacity-10 sm:w-8 sm:h-8" />}
      </div>
    </motion.div>
  );
}

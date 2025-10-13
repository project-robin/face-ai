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
      className="bg-white border border-gray-300 rounded-md p-6 hover:border-sage-100 transition-all"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <p className="text-neutral-500 text-xs font-normal uppercase tracking-wider">
            {title}
          </p>
          <h3 className="text-h2 font-normal mt-2" style={{ color }}>
            {value}
          </h3>
          <p className="text-neutral-600 text-xs mt-1">{subtitle}</p>
          {trend && (
            <p className="text-xs text-neutral-500 mt-2">{trend}</p>
          )}
        </div>
        {Icon && <Icon size={32} style={{ color }} className="opacity-10" />}
      </div>
    </motion.div>
  );
}

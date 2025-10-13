import { motion } from 'framer-motion';

interface ProgressBarProps {
  value: number;
  max: number;
  color: string;
  label: string;
  delay?: number;
}

export function ProgressBar({ value, max, color, label, delay = 0 }: ProgressBarProps) {
  const percentage = (value / max) * 100;

  return (
    <div className="mb-4">
      <div className="flex justify-between mb-2">
        <span className="text-sm font-normal text-neutral-700">{label}</span>
        <span className="text-sm font-normal" style={{ color }}>
          {value}/{max}
        </span>
      </div>
      <div className="w-full bg-neutral-200 rounded-sm h-2 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ delay, duration: 0.8, ease: 'easeOut' }}
          className="h-2 rounded-sm transition-all"
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}

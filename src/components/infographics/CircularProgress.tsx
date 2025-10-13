import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface CircularProgressProps {
  score: number; // 0-100
  size?: number;
  strokeWidth?: number;
  label?: string;
  subtitle?: string;
  color?: string;
  showPercentile?: boolean;
  delay?: number;
}

export function CircularProgress({
  score,
  size = 180,
  strokeWidth = 12,
  label,
  subtitle,
  color,
  showPercentile = false,
  delay = 0
}: CircularProgressProps) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (animatedScore / 100) * circumference;

  // Get color based on score
  const getColor = () => {
    if (color) return color;
    if (score >= 80) return '#8b5cf6'; // purple
    if (score >= 70) return '#10b981'; // emerald
    if (score >= 50) return '#3b82f6'; // blue
    if (score >= 30) return '#f59e0b'; // orange
    return '#ef4444'; // red
  };

  const scoreColor = getColor();

  useEffect(() => {
    const timer = setTimeout(() => {
      let current = 0;
      const increment = score / 60; // 60 frames for smooth animation
      const interval = setInterval(() => {
        current += increment;
        if (current >= score) {
          setAnimatedScore(score);
          clearInterval(interval);
        } else {
          setAnimatedScore(Math.round(current));
        }
      }, 16); // ~60fps

      return () => clearInterval(interval);
    }, delay);

    return () => clearTimeout(timer);
  }, [score, delay]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, delay: delay / 1000 }}
      className="relative inline-flex flex-col items-center justify-center"
    >
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
        />
        {/* Progress circle */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={scoreColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={circumference - progress}
          strokeLinecap="round"
          className="transition-all duration-300"
        />
      </svg>
      
      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold" style={{ color: scoreColor }}>
          {animatedScore}
        </span>
        {showPercentile && (
          <span className="text-xs text-neutral-500 mt-1">/ 100</span>
        )}
      </div>
      
      {/* Label */}
      {label && (
        <div className="mt-4 text-center">
          <p className="text-sm font-semibold text-neutral-800">{label}</p>
          {subtitle && (
            <p className="text-xs text-neutral-500 mt-1">{subtitle}</p>
          )}
        </div>
      )}
    </motion.div>
  );
}

import { Target, Clock, DollarSign, AlertCircle, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface ActionCardProps {
  action: {
    title: string;
    priority?: 'CRITICAL' | 'HIGH' | 'MEDIUM';
    impact: string;
    timeline?: string;
    steps?: string[];
    action?: string;
    cost?: string;
    difficulty?: string;
  };
  index: number;
}

export function ActionCard({ action, index }: ActionCardProps) {
  const priorityColors = {
    CRITICAL: 'bg-black text-white border-black',
    HIGH: 'bg-sage-100 text-black border-sage-100',
    MEDIUM: 'bg-white text-black border-gray-300',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      className="bg-white border border-gray-300 rounded-md p-6 hover:border-sage-100 transition-all"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h4 className="text-base font-normal text-black">{action.title}</h4>
            {action.priority && (
              <span className={`px-3 py-1 rounded-sm text-xs font-normal border uppercase tracking-wide ${priorityColors[action.priority]}`}>
                {action.priority}
              </span>
            )}
          </div>
          <div className="flex gap-4 text-xs text-neutral-600 mb-3 flex-wrap">
            <span className="flex items-center gap-1">
              <Target size={12} className="text-black" />
              <strong>{action.impact}</strong>
            </span>
            {action.timeline && (
              <span className="flex items-center gap-1">
                <Clock size={12} className="text-neutral-600" />
                {action.timeline}
              </span>
            )}
            {action.cost && (
              <span className="flex items-center gap-1">
                <DollarSign size={12} className="text-neutral-600" />
                {action.cost}
              </span>
            )}
          </div>
        </div>
      </div>
      
      {action.steps && action.steps.length > 0 && (
        <div className="bg-sage-50 border border-sage-100 rounded-sm p-4 mb-3">
          <p className="text-xs font-normal text-neutral-500 uppercase tracking-wide mb-2">Action Steps:</p>
          <ul className="space-y-2">
            {action.steps.map((step, idx) => (
              <li key={idx} className="flex items-start text-sm text-neutral-700">
                <CheckCircle size={14} className="text-black mr-2 mt-0.5 flex-shrink-0" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      
      {action.action && (
        <div className="bg-white border border-gray-300 rounded-sm p-3 mb-2">
          <p className="text-sm text-neutral-700">{action.action}</p>
        </div>
      )}
      
      {action.difficulty && (
        <div className="flex items-center text-xs text-neutral-600">
          <AlertCircle size={12} className="mr-1 text-black" />
          <span>{action.difficulty}</span>
        </div>
      )}
    </motion.div>
  );
}

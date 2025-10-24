import { motion } from 'framer-motion';
import { Users, Calendar, Lock, Globe, UserPlus } from 'lucide-react';

interface GroupCardProps {
  group: {
    id: string;
    name: string;
    description: string;
    focus_area: string;
    is_private: boolean;
    member_count: number;
    created_by: string;
    created_at: string;
  };
  index: number;
  onSelect: (group: any) => void;
  onJoin: (groupId: string) => void;
}

const FOCUS_AREAS = {
  general: 'General',
  skincare: 'Skincare',
  'anti-aging': 'Anti-Aging',
  acne: 'Acne Treatment',
  confidence: 'Confidence Building'
};

export function GroupCard({ group, index, onSelect, onJoin }: GroupCardProps) {
  const isJoined = false; // TODO: Check from user membership

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      className="feature-card-glass p-5 hover:shadow-lg transition-all"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            {group.is_private ? (
              <Lock className="w-4 h-4 text-neutral-500" />
            ) : (
              <Globe className="w-4 h-4 text-neutral-500" />
            )}
            <span className="text-xs bg-neutral-100 text-neutral-600 px-2 py-1 rounded-full">
              {FOCUS_AREAS[group.focus_area as keyof typeof FOCUS_AREAS] || group.focus_area}
            </span>
          </div>
          <h3 className="text-base font-normal text-black mb-1 line-clamp-2">{group.name}</h3>
          <div className="flex items-center gap-4 text-xs text-neutral-500">
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {group.member_count} members
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {new Date(group.created_at).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-neutral-700 mb-4 line-clamp-2">{group.description}</p>

      {/* Actions */}
      <div className="flex gap-2">
        <motion.button
          onClick={() => onSelect(group)}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="flex-1 btn-glass py-2 text-sm"
        >
          View Group
        </motion.button>

        {!isJoined && (
          <motion.button
            onClick={() => onJoin(group.id)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex items-center justify-center px-3 py-2 bg-sage-600 text-white rounded-lg text-sm hover:bg-sage-700 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, MessageCircle, Calendar, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface ProgressPostProps {
  post: {
    id: string;
    post_type: 'progress_update' | 'question' | 'tip' | 'celebration';
    content: string;
    before_image?: string;
    after_image?: string;
    metric_delta?: number;
    likes: number;
    created_at: string;
    user_id: string;
  };
  index: number;
}

const POST_TYPES = {
  progress_update: { label: 'Progress Update', icon: '📈', color: 'bg-blue-100 text-blue-700' },
  question: { label: 'Question', icon: '❓', color: 'bg-yellow-100 text-yellow-700' },
  tip: { label: 'Tip', icon: '💡', color: 'bg-green-100 text-green-700' },
  celebration: { label: 'Celebration', icon: '🎉', color: 'bg-purple-100 text-purple-700' }
};

export function ProgressPost({ post, index }: ProgressPostProps) {
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likes);

  const handleLike = () => {
    setLiked(!liked);
    setLikesCount(prev => liked ? prev - 1 : prev + 1);
  };

  const getMetricIcon = (delta?: number) => {
    if (!delta) return <Minus className="w-4 h-4 text-neutral-400" />;
    return delta > 0 ? (
      <TrendingUp className="w-4 h-4 text-green-600" />
    ) : (
      <TrendingDown className="w-4 h-4 text-red-600" />
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.5 }}
      className="bg-white border border-neutral-200 rounded-lg p-5 hover:shadow-md transition-all"
    >
      {/* Post Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">
            {POST_TYPES[post.post_type]?.icon || '📝'}
          </span>
          <div>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${POST_TYPES[post.post_type]?.color || 'bg-gray-100 text-gray-700'}`}>
              {POST_TYPES[post.post_type]?.label || post.post_type}
            </span>
            <div className="flex items-center gap-2 mt-1 text-xs text-neutral-500">
              <Calendar className="w-3 h-3" />
              {formatDate(post.created_at)}
            </div>
          </div>
        </div>

        {post.metric_delta && (
          <div className="flex items-center gap-1 text-sm">
            {getMetricIcon(post.metric_delta)}
            <span className={`font-medium ${
              post.metric_delta > 0 ? 'text-green-600' :
              post.metric_delta < 0 ? 'text-red-600' : 'text-neutral-600'
            }`}>
              {post.metric_delta > 0 ? '+' : ''}{post.metric_delta.toFixed(1)}
            </span>
          </div>
        )}
      </div>

      {/* Post Content */}
      <p className="text-sm text-neutral-700 mb-4 leading-relaxed">{post.content}</p>

      {/* Before/After Images */}
      {(post.before_image || post.after_image) && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          {post.before_image && (
            <div className="relative">
              <img
                src={post.before_image}
                alt="Before"
                className="w-full h-32 object-cover rounded-lg border border-neutral-200"
              />
              <span className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                Before
              </span>
            </div>
          )}
          {post.after_image && (
            <div className="relative">
              <img
                src={post.after_image}
                alt="After"
                className="w-full h-32 object-cover rounded-lg border border-neutral-200"
              />
              <span className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                After
              </span>
            </div>
          )}
        </div>
      )}

      {/* Post Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-neutral-100">
        <div className="flex items-center gap-4">
          <button
            onClick={handleLike}
            className={`flex items-center gap-2 text-sm transition-colors ${
              liked ? 'text-red-600' : 'text-neutral-500 hover:text-red-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
            <span>{likesCount}</span>
          </button>

          <button className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 transition-colors">
            <MessageCircle className="w-4 h-4" />
            <span>Reply</span>
          </button>
        </div>

        <span className="text-xs text-neutral-400">
          Anonymous Member
        </span>
      </div>
    </motion.div>
  );
}

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Loader, Send, TrendingUp } from 'lucide-react';
import { ProgressPost } from './ProgressPost';
import { useAuth } from '../../../contexts/AuthContext';

interface Post {
  id: string;
  post_type: 'progress_update' | 'question' | 'tip' | 'celebration';
  content: string;
  before_image?: string;
  after_image?: string;
  metric_delta?: number;
  likes: number;
  created_at: string;
  user_id: string;
}

interface GroupDetailProps {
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
  userId: string;
  onRefresh: () => void;
}

const POST_TYPES = {
  progress_update: { label: 'Progress Update', icon: '📈', color: 'bg-blue-100 text-blue-700' },
  question: { label: 'Question', icon: '❓', color: 'bg-yellow-100 text-yellow-700' },
  tip: { label: 'Tip', icon: '💡', color: 'bg-green-100 text-green-700' },
  celebration: { label: 'Celebration', icon: '🎉', color: 'bg-purple-100 text-purple-700' }
};

export function GroupDetail({ group, userId, onRefresh }: GroupDetailProps) {
  const { session } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newPost, setNewPost] = useState({
    content: '',
    postType: 'progress_update' as keyof typeof POST_TYPES,
    metricDelta: '',
    beforeImage: '',
    afterImage: ''
  });
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    fetchPosts();
  }, [group.id]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/groups/${group.id}/posts`
      );

      if (!response.ok) throw new Error('Failed to fetch posts');

      const data = await response.json();
      setPosts(data.posts || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async () => {
    if (!newPost.content.trim()) return;

    try {
      setPosting(true);
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/groups/${group.id}/posts`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            postType: newPost.postType,
            content: newPost.content,
            beforeImage: newPost.beforeImage || undefined,
            afterImage: newPost.afterImage || undefined,
            metricDelta: newPost.metricDelta ? parseFloat(newPost.metricDelta) : undefined
          })
        }
      );

      if (response.ok) {
        setNewPost({
          content: '',
          postType: 'progress_update',
          metricDelta: '',
          beforeImage: '',
          afterImage: ''
        });
        fetchPosts();
        onRefresh(); // Refresh group list to update member activity
      }
    } catch (err) {
      console.error('Failed to create post:', err);
    } finally {
      setPosting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Group Header */}
      <div className="feature-card-glass p-6 md:p-8">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-h2 font-normal text-black mb-2">{group.name}</h2>
            <p className="text-neutral-600 mb-4">{group.description}</p>
            <div className="flex items-center gap-4 text-sm text-neutral-500">
              <span>{group.member_count} members</span>
              <span>•</span>
              <span>Focus: {POST_TYPES[group.focus_area as keyof typeof POST_TYPES]?.label || group.focus_area}</span>
              <span>•</span>
              <span>{group.is_private ? 'Private' : 'Public'} group</span>
            </div>
          </div>
        </div>
      </div>

      {/* Create Post */}
      <div className="feature-card-glass p-6">
        <h3 className="text-h3 font-normal text-black mb-4">Share Your Progress</h3>

        <div className="mb-4">
          <label className="text-sm font-normal text-neutral-700 mb-2 block">Post Type</label>
          <select
            value={newPost.postType}
            onChange={(e) => setNewPost({ ...newPost, postType: e.target.value as keyof typeof POST_TYPES })}
            className="w-full p-3 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:border-sage-400"
          >
            {Object.entries(POST_TYPES).map(([type, config]) => (
              <option key={type} value={type}>
                {config.icon} {config.label}
              </option>
            ))}
          </select>
        </div>

        <textarea
          value={newPost.content}
          onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
          placeholder="Share your thoughts, progress, or questions..."
          className="w-full p-3 border border-neutral-200 rounded-lg text-sm resize-none focus:outline-none focus:border-sage-400 mb-3"
          rows={4}
        />

        {newPost.postType === 'progress_update' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <input
              type="number"
              step="0.1"
              placeholder="Score improvement (optional)"
              value={newPost.metricDelta}
              onChange={(e) => setNewPost({ ...newPost, metricDelta: e.target.value })}
              className="p-3 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:border-sage-400"
            />
            <input
              type="url"
              placeholder="Before photo URL (optional)"
              value={newPost.beforeImage}
              onChange={(e) => setNewPost({ ...newPost, beforeImage: e.target.value })}
              className="p-3 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:border-sage-400"
            />
            <input
              type="url"
              placeholder="After photo URL (optional)"
              value={newPost.afterImage}
              onChange={(e) => setNewPost({ ...newPost, afterImage: e.target.value })}
              className="p-3 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:border-sage-400"
            />
          </div>
        )}

        <button
          onClick={handleCreatePost}
          disabled={posting || !newPost.content.trim()}
          className="btn-glass py-3 px-6 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {posting ? (
            <>
              <Loader className="w-4 h-4 animate-spin" />
              Posting...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Share Post
            </>
          )}
        </button>
      </div>

      {/* Posts Feed */}
      <div className="feature-card-glass p-6">
        <h3 className="text-h3 font-normal text-black mb-6">Recent Posts</h3>

        {/* Error State */}
        {error && (
          <div className="flex items-start gap-3 border border-red-200 bg-red-50 p-4 rounded-lg mb-6">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-900">Error</p>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center gap-3 py-8">
            <Loader className="w-5 h-5 animate-spin text-neutral-600" />
            <p className="text-neutral-600">Loading posts...</p>
          </div>
        )}

        {/* Posts List */}
        {!loading && posts.length > 0 && (
          <div className="space-y-4">
            {posts.map((post, idx) => (
              <ProgressPost key={post.id} post={post} index={idx} />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && posts.length === 0 && !error && (
          <div className="text-center py-8">
            <TrendingUp className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
            <p className="text-neutral-600">No posts yet</p>
            <p className="text-sm text-neutral-500 mt-1">Be the first to share your progress!</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

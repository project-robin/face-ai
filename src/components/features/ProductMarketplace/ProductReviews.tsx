import { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, MessageSquare } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';

interface Review {
  id: string;
  rating: number;
  review_text: string;
  verified_progress: boolean;
  created_at: string;
}

interface ProductReviewsProps {
  productId: string;
}

export function ProductReviews({ productId }: ProductReviewsProps) {
  const { session } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newReview, setNewReview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitReview = async () => {
    if (!newReview.trim()) return;

    try {
      setSubmitting(true);
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/products/${productId}/review`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            rating: newRating,
            reviewText: newReview,
            verifiedProgress: false
          })
        }
      );

      if (response.ok) {
        setNewReview('');
        setNewRating(5);
        // Refetch reviews
        fetchReviews();
      }
    } catch (err) {
      console.error('Failed to submit review:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/products/${productId}/reviews`
      );

      if (response.ok) {
        const data = await response.json();
        setReviews(data.reviews || []);
      }
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Submit Review */}
      <div className="bg-sage-50 rounded-lg p-4 border border-sage-100">
        <p className="text-sm font-normal text-neutral-700 mb-3">Share Your Experience</p>
        
        <div className="mb-3">
          <label className="text-xs text-neutral-600 uppercase tracking-wide mb-2 block">Rating</label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => setNewRating(star)}
                className="text-2xl transition-transform hover:scale-110"
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= newRating ? 'fill-yellow-400 text-yellow-400' : 'text-neutral-300'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={newReview}
          onChange={(e) => setNewReview(e.target.value)}
          placeholder="Share your thoughts about this product..."
          className="w-full p-3 border border-neutral-200 rounded-lg text-sm resize-none focus:outline-none focus:border-sage-400 mb-3"
          rows={3}
        />

        <button
          onClick={handleSubmitReview}
          disabled={submitting || !newReview.trim()}
          className="btn-glass py-2 px-4 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? 'Posting...' : 'Post Review'}
        </button>
      </div>

      {/* Reviews List */}
      <div>
        <p className="text-sm font-normal text-neutral-700 mb-4 flex items-center gap-2">
          <MessageSquare className="w-4 h-4" />
          {reviews.length} Reviews
        </p>

        {loading ? (
          <p className="text-sm text-neutral-500">Loading reviews...</p>
        ) : reviews.length > 0 ? (
          <div className="space-y-3">
            {reviews.map((review, idx) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-white border border-neutral-200 rounded-lg p-4"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3 h-3 ${
                          i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-neutral-300'
                        }`}
                      />
                    ))}
                  </div>
                  {review.verified_progress && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                      ✓ Verified Progress
                    </span>
                  )}
                </div>
                <p className="text-sm text-neutral-700">{review.review_text}</p>
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">No reviews yet. Be the first to review!</p>
        )}
      </div>
    </div>
  );
}

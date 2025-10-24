import { motion } from 'framer-motion';
import { Star, ExternalLink } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';

interface ProductCardProps {
  product: {
    id: string;
    product_name: string;
    brand: string;
    description: string;
    affiliate_url: string;
    image_url?: string;
    price_range: string;
    rating: number;
    harmony_match_score: number;
  };
  index: number;
  onSelect: (product: any) => void;
}

export function ProductCard({ product, index, onSelect }: ProductCardProps) {
  const { session } = useAuth();
  
  const handleClick = async () => {
    try {
      const token = session?.access_token;
      await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/products/${product.id}/click`,
        {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );
    } catch (err) {
      console.error('Failed to track click:', err);
    }
    onSelect(product);
  };

  const scoreColor = product.harmony_match_score >= 80 ? '#059669' : product.harmony_match_score >= 60 ? '#0284C7' : '#D97706';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      onClick={handleClick}
      className="feature-card-glass p-5 cursor-pointer hover:shadow-lg transition-all group"
    >
      {/* Product Image Placeholder */}
      <div className="w-full h-40 bg-gradient-to-br from-neutral-100 to-neutral-200 rounded-lg mb-4 flex items-center justify-center overflow-hidden">
        {product.image_url ? (
          <img src={product.image_url} alt={product.product_name} className="w-full h-full object-cover" />
        ) : (
          <div className="text-neutral-400 text-3xl">📦</div>
        )}
      </div>

      {/* Harmony Score Badge */}
      <div className="absolute top-4 right-4 bg-white rounded-full w-12 h-12 flex items-center justify-center shadow-md border-2" style={{ borderColor: scoreColor }}>
        <span className="text-sm font-bold" style={{ color: scoreColor }}>
          {product.harmony_match_score.toFixed(0)}
        </span>
      </div>

      {/* Product Info */}
      <h3 className="text-base font-normal text-black mb-1 line-clamp-2">{product.product_name}</h3>
      <p className="text-xs text-neutral-600 mb-3">{product.brand}</p>

      {/* Description */}
      <p className="text-sm text-neutral-700 mb-4 line-clamp-2">{product.description}</p>

      {/* Rating & Price */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-1">
          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
          <span className="text-sm font-medium text-neutral-700">{product.rating.toFixed(1)}</span>
        </div>
        <span className="text-sm font-medium text-neutral-600 bg-neutral-100 px-2 py-1 rounded">
          {product.price_range}
        </span>
      </div>

      {/* CTA Button */}
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full btn-glass py-2 text-sm flex items-center justify-center gap-2"
      >
        <span>View Details</span>
        <ExternalLink className="w-4 h-4" />
      </motion.button>
    </motion.div>
  );
}

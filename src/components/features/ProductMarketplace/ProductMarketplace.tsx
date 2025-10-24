import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Loader, ShoppingBag } from 'lucide-react';
import { ProductCard } from './ProductCard';
import { useAuth } from '../../../contexts/AuthContext';

interface Product {
  id: string;
  product_name: string;
  brand: string;
  description: string;
  affiliate_url: string;
  image_url?: string;
  price_range: string;
  rating: number;
  harmony_match_score: number;
}

interface ProductMarketplaceProps {
  reportId: string;
}

export function ProductMarketplace({ reportId }: ProductMarketplaceProps) {
  const { session } = useAuth();
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    fetchRecommendations();
  }, [reportId]);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/products/recommendations/${reportId}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (!response.ok) throw new Error('Failed to fetch recommendations');

      const data = await response.json();
      setRecommendations(data.recommendations || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="feature-card-glass p-6">
        <div className="flex items-center gap-3 mb-2">
          <ShoppingBag className="w-6 h-6 text-black" />
          <h2 className="text-h2 font-normal text-black">Personalized Product Marketplace</h2>
        </div>
        <p className="text-neutral-600">AI-curated products matched to your facial analysis</p>
      </div>

      {/* Error State */}
      {error && (
        <div className="feature-card-glass p-4 flex items-start gap-3 border border-red-200 bg-red-50">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-900">Error</p>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="feature-card-glass p-8 flex items-center justify-center gap-3">
          <Loader className="w-5 h-5 animate-spin text-neutral-600" />
          <p className="text-neutral-600">Finding perfect products for you...</p>
        </div>
      )}

      {/* Products Grid */}
      {!loading && recommendations.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.map((product, idx) => (
              <ProductCard
                key={product.id}
                product={product}
                index={idx}
                onSelect={setSelectedProduct}
              />
            ))}
          </div>

          {/* Selected Product Details */}
          {selectedProduct && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="feature-card-glass p-6 md:p-8"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-h3 font-normal text-black">{selectedProduct.product_name}</h3>
                  <p className="text-sm text-neutral-600 mt-1">{selectedProduct.brand}</p>
                </div>
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="text-neutral-400 hover:text-neutral-600"
                >
                  ✕
                </button>
              </div>

              <p className="text-sm text-neutral-700 mb-4">{selectedProduct.description}</p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-sage-50 rounded-lg p-3 border border-sage-100">
                  <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Harmony Score</p>
                  <p className="text-2xl font-normal text-sage-600">{selectedProduct.harmony_match_score.toFixed(0)}</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
                  <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Rating</p>
                  <p className="text-2xl font-normal text-blue-600">⭐ {selectedProduct.rating.toFixed(1)}</p>
                </div>
                <div className="bg-purple-50 rounded-lg p-3 border border-purple-100">
                  <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Price Range</p>
                  <p className="text-lg font-normal text-purple-600">{selectedProduct.price_range}</p>
                </div>
                <div className="bg-orange-50 rounded-lg p-3 border border-orange-100">
                  <p className="text-xs text-neutral-600 uppercase tracking-wide mb-1">Match</p>
                  <p className="text-lg font-normal text-orange-600">Perfect Fit</p>
                </div>
              </div>

              <a
                href={selectedProduct.affiliate_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-glass w-full py-3 text-center inline-block"
              >
                View on Amazon
              </a>
            </motion.div>
          )}
        </>
      )}

      {/* Empty State */}
      {!loading && recommendations.length === 0 && !error && (
        <div className="feature-card-glass p-8 text-center">
          <ShoppingBag className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
          <p className="text-neutral-600">No recommendations available yet</p>
        </div>
      )}
    </motion.div>
  );
}

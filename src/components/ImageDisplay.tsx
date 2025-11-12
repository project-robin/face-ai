import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ZoomIn, Download } from 'lucide-react';

interface ImageDisplayProps {
  imageUrl: string;
  alt?: string;
  className?: string;
  showControls?: boolean;
  imageClassName?: string;
}

/**
 * ImageDisplay Component
 * Displays uploaded images with Apple liquid glass aesthetic
 * Features: zoom modal, download, responsive design
 *
 * Backward Compatible:
 * - Supports Supabase Storage URLs (https://...supabase.co/storage/v1/object/public/...)
 * - Supports base64 data URLs (data:image/jpeg;base64,...)
 * - Supports blob URLs (blob:...)
 */
export function ImageDisplay({ 
  imageUrl, 
  alt = 'Uploaded photo', 
  className = '',
  showControls = true,
  imageClassName = '',
}: ImageDisplayProps) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = 'facial-analysis-photo.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (imageError) {
    return (
      <div className={`glass-card p-6 text-center ${className}`}>
        <p className="text-neutral-500 text-sm">Image unavailable</p>
      </div>
    );
  }

  return (
    <>
      {/* Main Image Display */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={`glass-card overflow-hidden ${className}`}
      >
        {/* Image Container */}
        <div className="relative group">
          <img
            src={imageUrl}
            alt={alt}
            className={`w-full rounded-lg transition-opacity duration-300 ${
              imageClassName ? imageClassName : 'h-auto'
            } ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
          />
          
          {/* Loading State */}
          {!imageLoaded && !imageError && (
            <div className="absolute inset-0 flex items-center justify-center bg-neutral-100 rounded-lg">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
            </div>
          )}

          {/* Hover Overlay with Controls */}
          {showControls && imageLoaded && (
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 rounded-lg flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100">
              <button
                onClick={() => setIsZoomed(true)}
                className="btn-glass px-4 py-2 flex items-center gap-2 text-sm"
                aria-label="Zoom image"
              >
                <ZoomIn className="w-4 h-4" />
                <span>Zoom</span>
              </button>
              <button
                onClick={handleDownload}
                className="btn-glass px-4 py-2 flex items-center gap-2 text-sm"
                aria-label="Download image"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </button>
            </div>
          )}
        </div>

        {/* Image Info */}
        <div className="mt-3 px-2">
          <p className="text-xs text-neutral-500 font-normal">
            Original uploaded photo
          </p>
        </div>
      </motion.div>

      {/* Zoom Modal */}
      <AnimatePresence>
        {isZoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setIsZoomed(false)}
          >
            {/* Close Button */}
            <button
              onClick={() => setIsZoomed(false)}
              className="absolute top-4 right-4 btn-glass p-3 rounded-full"
              aria-label="Close zoom"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Zoomed Image */}
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="max-w-5xl max-h-[90vh] overflow-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={imageUrl}
                alt={alt}
                className="w-full h-auto rounded-lg shadow-2xl"
              />
            </motion.div>

            {/* Download Button in Modal */}
            <button
              onClick={handleDownload}
              className="absolute bottom-4 right-4 btn-glass px-6 py-3 flex items-center gap-2"
              aria-label="Download image"
            >
              <Download className="w-5 h-5" />
              <span>Download</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/**
 * CompactImageDisplay Component
 * Smaller version for thumbnails and previews
 */
export function CompactImageDisplay({ 
  imageUrl, 
  alt = 'Photo', 
  className = '' 
}: Omit<ImageDisplayProps, 'showControls'>) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  if (imageError) {
    return (
      <div className={`bg-neutral-100 rounded-lg flex items-center justify-center ${className}`}>
        <p className="text-neutral-400 text-xs">No image</p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-lg ${className}`}>
      <img
        src={imageUrl}
        alt={alt}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          imageLoaded ? 'opacity-100' : 'opacity-0'
        }`}
        onLoad={() => setImageLoaded(true)}
        onError={() => setImageError(true)}
      />
      
      {!imageLoaded && !imageError && (
        <div className="absolute inset-0 flex items-center justify-center bg-neutral-100">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-neutral-400"></div>
        </div>
      )}
    </div>
  );
}


import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, X, Calendar, ChevronLeft, ChevronRight, Download } from 'lucide-react';

interface ProgressPhoto {
  id: string;
  photo_url: string;
  check_in_date: string;
  week_number: number | null;
}

interface ProgressPhotoGalleryProps {
  photos: ProgressPhoto[];
}

export function ProgressPhotoGallery({ photos }: ProgressPhotoGalleryProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handlePrevious = () => {
    if (selectedPhoto !== null && selectedPhoto > 0) {
      setSelectedPhoto(selectedPhoto - 1);
    }
  };

  const handleNext = () => {
    if (selectedPhoto !== null && selectedPhoto < photos.length - 1) {
      setSelectedPhoto(selectedPhoto + 1);
    }
  };

  const handleDownload = (url: string, date: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `progress-photo-${date}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (photos.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="p-8 text-center rounded-xl bg-neutral-50"
      >
        <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Camera className="w-8 h-8 text-neutral-400" />
        </div>
        <h3 className="text-xl font-normal text-black mb-2">No Progress Photos Yet</h3>
        <p className="text-sm text-neutral-600 max-w-md mx-auto">
          Upload photos during your weekly check-ins to track your transformation visually over time.
        </p>
      </motion.div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="p-6 md:p-8"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl md:text-2xl font-normal text-black tracking-tight">
            Progress Gallery
          </h2>
          <div className="text-sm text-neutral-600">
            {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
          </div>
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {photos.map((photo, index) => (
            <motion.div
              key={photo.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 + index * 0.05 }}
              onClick={() => setSelectedPhoto(index)}
              className="group relative aspect-square rounded-lg overflow-hidden cursor-pointer bg-neutral-100"
            >
              <img
                src={photo.photo_url}
                alt={`Progress photo from ${formatDate(photo.check_in_date)}`}
                className="w-full h-full object-cover transition-transform group-hover:scale-110"
                loading="lazy"
              />
              
              {/* Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <div className="flex items-center gap-1 text-white text-xs mb-1">
                    <Calendar className="w-3 h-3" />
                    <span>{formatDate(photo.check_in_date)}</span>
                  </div>
                  {photo.week_number && (
                    <span className="text-xs px-2 py-0.5 bg-white/20 text-white rounded-full">
                      Week {photo.week_number}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Comparison Tip */}
        {photos.length >= 2 && (
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-900">
              <strong>💡 Pro tip:</strong> Click any photo to view it larger and compare your progress over time!
            </p>
          </div>
        )}
      </motion.div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {selectedPhoto !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhoto(null)}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full"
            >
              {/* Close Button */}
              <button
                onClick={() => setSelectedPhoto(null)}
                className="absolute -top-12 right-0 p-2 text-white hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              {/* Image */}
              <div className="relative bg-neutral-900 rounded-lg overflow-hidden">
                <img
                  src={photos[selectedPhoto].photo_url}
                  alt={`Progress photo ${selectedPhoto + 1}`}
                  className="w-full max-h-[80vh] object-contain"
                />

                {/* Info Overlay */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
                  <div className="flex items-center justify-between text-white">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Calendar className="w-4 h-4" />
                        <span className="text-sm">
                          {formatDate(photos[selectedPhoto].check_in_date)}
                        </span>
                      </div>
                      {photos[selectedPhoto].week_number && (
                        <span className="text-xs px-2 py-1 bg-white/20 rounded-full">
                          Week {photos[selectedPhoto].week_number}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => handleDownload(
                        photos[selectedPhoto].photo_url,
                        photos[selectedPhoto].check_in_date
                      )}
                      className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                      title="Download photo"
                    >
                      <Download className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Navigation */}
              {photos.length > 1 && (
                <>
                  {selectedPhoto > 0 && (
                    <button
                      onClick={handlePrevious}
                      className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-12 p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                    >
                      <ChevronLeft className="w-6 h-6 text-white" />
                    </button>
                  )}
                  {selectedPhoto < photos.length - 1 && (
                    <button
                      onClick={handleNext}
                      className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-12 p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                    >
                      <ChevronRight className="w-6 h-6 text-white" />
                    </button>
                  )}
                </>
              )}

              {/* Photo Counter */}
              <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 text-white text-sm">
                {selectedPhoto + 1} / {photos.length}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

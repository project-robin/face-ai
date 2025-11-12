import { ImageDisplay } from '../ImageDisplay';

interface StyleCheckPreviewProps {
  imageUrl: string | null;
  alt?: string;
  className?: string;
  imageClassName?: string;
}

/**
 * StyleCheckPreview
 * - Left column preview shell for Style Check results.
 * - Uses existing glass-card and ImageDisplay tokens for visual consistency.
 * - Purely presentational; no side effects.
 */
export function StyleCheckPreview({ imageUrl, alt = 'Analyzed look', className, imageClassName }: StyleCheckPreviewProps) {
  if (imageUrl) {
    const containerClasses = ['glass-card w-full max-w-full rounded-2xl overflow-hidden', className].filter(Boolean).join(' ');
    const composedImageClass = ['rounded-2xl', imageClassName].filter(Boolean).join(' ');
    return (
      <div className={containerClasses}>
        <ImageDisplay
          imageUrl={imageUrl}
          alt={alt}
          className={composedImageClass}
        />
      </div>
    );
  }

  const containerClasses = ['glass-card flex w-full max-w-full flex-col gap-1.5 rounded-2xl p-5 md:p-6', className].filter(Boolean).join(' ');

  return (
    <div className={containerClasses}>
      <p className="text-sm font-medium text-neutral-800">
        Preview
      </p>
      <p className="text-sm text-neutral-500">
        Your analyzed look will appear here after you upload a photo.
      </p>
    </div>
  );
}
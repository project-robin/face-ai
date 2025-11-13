import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Enhancement } from '../../types/signature';
import { EnhancementCard } from './EnhancementCard';

interface EnhancementCarouselProps {
  enhancements: Enhancement[];
}

export function EnhancementCarousel({ enhancements }: EnhancementCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    const container = scrollRef.current;
    if (!container) return;

    const scrollAmount = container.getBoundingClientRect().width * 0.9;
    container.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  if (enhancements.length === 0) {
    return null;
  }

  return (
    <div className="relative">
      {enhancements.length > 1 && (
        <div className="flex justify-end gap-2 mb-4">
          <button
            type="button"
            aria-label="Scroll enhancements left"
            onClick={() => scroll('left')}
            className="glass-card w-10 h-10 flex items-center justify-center hover:bg-sage-50 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-black" />
          </button>
          <button
            type="button"
            aria-label="Scroll enhancements right"
            onClick={() => scroll('right')}
            className="glass-card w-10 h-10 flex items-center justify-center hover:bg-sage-50 transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-black" />
          </button>
        </div>
      )}

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-2 scroll-smooth snap-x snap-mandatory"
      >
        {enhancements.map((enhancement, idx) => (
          <div
            key={`${enhancement.area}-${idx}`}
            className="snap-start shrink-0 basis-[calc(100%-1rem)] sm:basis-[calc(70%-1rem)] lg:basis-[calc(50%-1rem)] xl:basis-[calc(40%-1rem)]"
          >
            <EnhancementCard enhancement={enhancement} />
          </div>
        ))}
      </div>
    </div>
  );
}

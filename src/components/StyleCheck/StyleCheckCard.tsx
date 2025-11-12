import { type ReactNode, useState } from 'react';
import { ChevronDown } from 'lucide-react';

type StatusTone = 'success' | 'warning' | 'error' | 'neutral';

interface StatusBadge {
  label: string;
  tone: StatusTone;
}

interface StyleCheckCardProps {
  title: string;
  summary?: string;
  defaultExpanded?: boolean;
  statusBadge?: StatusBadge;
  children?: ReactNode;
}

const toneClasses: Record<StatusTone, string> = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  warning: 'bg-amber-50 text-amber-700 border-amber-100',
  error: 'bg-rose-50 text-rose-700 border-rose-100',
  neutral: 'bg-neutral-50 text-neutral-600 border-neutral-100'
};

export function StyleCheckCard({
  title,
  summary,
  defaultExpanded = false,
  statusBadge,
  children
}: StyleCheckCardProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);

  const handleToggle = () => {
    setIsExpanded((prev) => !prev);
  };

  const badgeClass =
    statusBadge
      ? toneClasses[statusBadge.tone] ?? toneClasses.neutral
      : '';

  return (
    <div className="glass-card w-full min-w-0 rounded-2xl border border-white/15 p-4 transition-all duration-200 md:p-5">
      {/* Header */}
      <button
        type="button"
        onClick={handleToggle}
        className="flex w-full cursor-pointer items-center justify-between gap-3"
      >
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="text-base font-normal text-neutral-900 md:text-lg">
            {title}
          </h3>
          {statusBadge && (
            <span
              className={
                'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium border ' +
                badgeClass
              }
            >
              {statusBadge.label}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {summary && (
            <span className="hidden max-w-[220px] truncate text-xs text-neutral-500 md:inline-block">
              {summary}
            </span>
          )}
          <ChevronDown
            className={
              'w-4 h-4 text-neutral-500 transition-transform duration-200 ' +
              (isExpanded ? 'rotate-180' : '')
            }
          />
        </div>
      </button>

      {/* Summary (mobile / always visible block under header) */}
      {summary && (
        <p className="mt-1.5 break-words text-xs text-neutral-600 md:mt-2 md:text-sm">
          {summary}
        </p>
      )}

      {/* Body */}
      <div
        className={
          'transition-[max-height,opacity] duration-200 ease-out overflow-hidden ' +
          (isExpanded ? 'opacity-100 mt-3' : 'opacity-0 max-h-0')
        }
      >
        {isExpanded && (
          <div className="text-sm text-neutral-700 space-y-2">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

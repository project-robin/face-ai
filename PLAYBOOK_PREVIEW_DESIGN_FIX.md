# PlaybookPreview Component Design Update

## File: `src/components/insights/PlaybookPreview.tsx`

Replace the entire component with this updated version matching DESIGN_SYSTEM.md:

```typescript
import { motion } from 'framer-motion';
import { CheckCircle2, ArrowRight, Target, Clock, TrendingUp } from 'lucide-react';
import { AdaptivePlaybook } from '../../types/playbook';

interface PlaybookPreviewProps {
  playbook: AdaptivePlaybook | null;
  onViewFullPlaybook?: () => void;
}

export function PlaybookPreview({ playbook, onViewFullPlaybook }: PlaybookPreviewProps) {
  if (!playbook) return null;

  const progressPercentage = ((playbook.baselineScore - playbook.shortTermTarget) /
    (playbook.longTermTarget - playbook.shortTermTarget)) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-6 py-6"
    >
      <div className="card-muse p-6">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-sage-50 flex items-center justify-center rounded-sm border border-gray-300">
              <Target className="w-5 h-5 text-sage-100" />
            </div>
            <div>
              <h3 className="text-lg font-normal text-black">Your Playbook</h3>
              <p className="text-xs text-neutral-600">Personalized transformation strategy</p>
            </div>
          </div>
          <button
            onClick={onViewFullPlaybook}
            className="flex items-center gap-2 px-4 py-2 bg-sage-50 hover:bg-sage-100 text-black rounded-sm transition-all text-sm font-normal border border-gray-300"
          >
            View Full Playbook
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Overview */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="card-muse p-4">
            <p className="text-xs text-neutral-600 mb-1">Current Score</p>
            <p className="text-2xl font-normal text-black">{playbook.baselineScore.toFixed(1)}</p>
          </div>
          <div className="card-muse p-4">
            <p className="text-xs text-neutral-600 mb-1">Short-term Target</p>
            <p className="text-2xl font-normal text-black">{playbook.shortTermTarget.toFixed(1)}</p>
          </div>
          <div className="card-muse p-4">
            <p className="text-xs text-neutral-600 mb-1">Long-term Potential</p>
            <p className="text-2xl font-normal text-black">{playbook.longTermTarget.toFixed(1)}</p>
          </div>
        </div>

        {/* Phases Overview */}
        <div className="space-y-3">
          <h4 className="text-sm font-normal text-black">Transformation Phases</h4>
          <div className="grid md:grid-cols-3 gap-3">
            {playbook.phases.map((phase, idx) => (
              <motion.div
                key={idx}
                whileHover={{ scale: 1.02 }}
                className="card-muse p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-100" />
                  <h5 className="text-sm font-normal text-black">{phase.name}</h5>
                </div>
                <p className="text-xs text-neutral-600 mb-2">{phase.description}</p>
                <div className="flex items-center gap-2 text-xs text-neutral-600">
                  <Clock className="w-3 h-3" />
                  <span>{phase.duration}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Quick Metrics */}
        {playbook.metrics && playbook.metrics.length > 0 && (
          <div className="mt-6 pt-6 border-t border-gray-300">
            <h4 className="text-sm font-normal text-black mb-3">Key Metrics</h4>
            <div className="grid md:grid-cols-4 gap-3">
              {playbook.metrics.slice(0, 4).map((metric, idx) => (
                <div key={idx} className="card-muse p-3 bg-sage-50">
                  <p className="text-xs text-neutral-600 mb-1">{metric.name}</p>
                  <p className="text-lg font-normal text-black">
                    {typeof metric.current === 'number' ? metric.current.toFixed(1) : metric.current}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendingUp className="w-3 h-3 text-sage-100" />
                    <p className="text-xs text-neutral-600">
                      Target: {typeof metric.target === 'number' ? metric.target.toFixed(1) : metric.target}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
```

## Changes Made:

### Colors:
- ❌ Removed all `glow-*` colors
- ✅ Used `sage-50`, `sage-100`, `black`, `neutral-600`
- ✅ Used `border-gray-300` for all borders

### Typography:
- ❌ Removed `font-semibold` and `font-bold`
- ✅ Used only `font-normal` throughout

### Layout:
- ❌ Removed `glass-card` class
- ✅ Used `card-muse` pattern
- ❌ Removed `rounded-lg`, `rounded-full`
- ✅ Used `rounded-sm` consistently
- ❌ Removed `border-glow-cream`
- ✅ Used `border-gray-300`

### Backgrounds:
- ❌ Removed `bg-white/70`, `bg-white/50`
- ✅ Used `card-muse` (white background)
- ✅ Used `bg-sage-50` for accented cards

### Animations:
- ✅ Kept `motion` and `whileHover={{ scale: 1.02 }}`
- ✅ Kept animation delays

---

## Testing Checklist:

After implementing, verify:
- [ ] Playbook Preview visible on Report page
- [ ] Playbook Preview visible on Results page
- [ ] All colors match DESIGN_SYSTEM.md
- [ ] Only font-normal used (no bold/semibold)
- [ ] Card borders are border-gray-300
- [ ] Icons use sage-100 color
- [ ] Hover effects work smoothly
- [ ] Responsive on mobile devices
- [ ] No console errors

---

**Implementation Status**: Ready to apply - copy the entire component code above

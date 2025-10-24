# Fix Implementation Plan - Face AI Mobile Issues

**Date:** October 24, 2025  
**Scope:** Mobile layout and score presentation fixes across Profile, Report Detail, Dashboard, and Landing pages

---

## Phase Breakdown

- **Phase 1 – Score Normalization:** ensure every surface divides Supabase scores (0-100) down to 0-10 before formatting.
- **Phase 2 – Transformation Path Responsiveness:** shrink padding and update chart containers so 375–414px widths render cleanly.
- **Phase 3 – Tab Navigation Improvements:** rework the overview/roadmap/analysis/features rail for horizontal scroll and touch ergonomics.
- **Phase 4 – Bar Graph & Feature Layout:** prevent horizontal overflow in improvement bars and feature rows.
- **Phase 5 – Home Page Section Removal:** delete the lingering “Ready to Get Started?” block duplicated on the analysis flow.
- **Phase 6 – Supporting Utilities & Regression:** add reusable helpers and standardize card spacing without breaking desktop.

---

## Detailed Steps

### Phase 1 – Score Normalization (`src/pages/UserProfile.tsx`, `src/pages/ReportDetail.tsx`)
- Wrap every score render with a null-check and `(value / 10).toFixed(1)`.
- Use `!= null` guards so legitimate `0` values still render as `0.0`.
- Update attractiveness and harmony sub-metrics to share the same formatting logic.

### Phase 2 – Transformation Path Responsiveness (`src/components/dashboard/InteractiveDashboard.tsx`)
- Reduce padding on the surrounding glass card to `p-4 md:p-8` and trim heading margins for mobile.
- Place the line chart inside a height-controlled wrapper (`h-[240px] md:h-[320px]`) with custom margins and smaller ticks.
- Convert the stage summary grid to `grid-cols-2 sm:grid-cols-4`, shrinking typography/padding for phone widths.

### Phase 3 – Tab Navigation Improvements (`InteractiveDashboard.tsx`, `src/index.css`)
- Replace `flex-1` with `flex-shrink-0` + `min-w-[120px]` so tabs become horizontally scrollable.
- Add `scrollbar-hide`, `snap-x`, and `snap-start` for smooth touch scrolling and remove trailing border on the final tab.
- Register `.scrollbar-hide` helper inside the Tailwind utilities layer.

### Phase 4 – Bar Graph Layout & Feature Rows (`InteractiveDashboard.tsx`)
- Stack feature rows vertically on mobile (`flex-col sm:flex-row`) and allow the label column to span `w-full` before `sm`.
- For the Improvement Potential chart, heighten the container, rotate axis labels, set tighter margins, and drop padding to `p-4 md:p-8` to keep bars centered.

### Phase 5 – Home Page Section Removal (`src/pages/LandingPage.tsx`)
- Remove the entire trailing CTA section so only the hero + feature sections remain.

### Phase 6 – Supporting Utilities & Card Spacing (`InteractiveDashboard.tsx`, `src/index.css`)
- Normalize all glass/white card padding to `p-4 md:p-8` (or `p-4 md:p-6`) to prevent mobile overflow.
- Slightly reduce feature-card padding (`p-5 md:p-6`) for the detailed feature grid.
- Register `.scrollbar-hide` helper inside the Tailwind utilities layer.

---

## Implementation Checklist

- [x] **Phase 1:** Scores render in the 0–10 range on Profile and Report views.
- [x] **Phase 2:** Transformation graph/cards adapt at 375–414px without overflow.
- [x] **Phase 3:** Tab rail scrolls horizontally with snap behavior and hidden scrollbar styling.
- [x] **Phase 4:** Feature rows wrap cleanly and Improvement Potential chart maintains spacing.
- [x] **Phase 5:** Duplicate landing CTA removed from the home page.
- [x] **Phase 6:** Padding harmonized and `.scrollbar-hide` utility available for reuse.

---

## Testing Plan

1. **Static checks** – `npm run lint`, `npm run typecheck`.
2. **Viewport sanity**
   - 375px (iPhone SE): check Profile, Report, Dashboard tabs.
   - 390px (iPhone 12/13): confirm charts retain spacing.
   - 414px (Pixel XL): verify no horizontal scrollbars.
3. **Desktop regression** – widen to ≥1024px to ensure padding tweaks don’t collapse desktop layout.

---

## Rollback

If issues surface, revert via `git checkout -- <file>` per affected file or use `git revert` on the final commit. Changes are isolated to presentation logic, so rollback risk is low.

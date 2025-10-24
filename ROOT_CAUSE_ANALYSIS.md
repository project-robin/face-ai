# Root Cause Analysis - Face AI Mobile Issues

**Date:** October 24, 2025  
**Environment:** Local Vite client (`http://localhost:5173`) inspected with Chrome DevTools MCP (viewports 375px, 390px, 414px)

---

## Summary

The mobile regressions arose from desktop-biased layout assumptions inside `InteractiveDashboard.tsx` and missing score normalization on the profile/report pages. Fixed-height charts, rigid grid definitions, and equal-width tabs produced cramped layouts below 640px. Score values retrieved from Supabase are stored on a 0-100 scale, but pages rendered them directly without normalizing to the intended 0-10 scale, producing numeric values that appeared “10× too high.”

---

## Detailed Findings

### 1. Score Formatting Bug
- **Symptom:** Profile cards and report headers display `52.0` instead of `5.20`.
- **Root Cause:** `overall_score`, `attractiveness_score`, and `facial_harmony` persisted in a 0-100 range were rendered with `.toFixed(1)` but never divided by 10. (`src/pages/UserProfile.tsx`, `src/pages/ReportDetail.tsx`).
- **Fix:** Normalize values at render time with `(score / 10).toFixed(1)` and guard against `0`/`null` so `0.0` still shows.

### 2. Transformation Path Line Chart Congestion
- **Symptom:** Chart overflows vertically and the four milestone cards wrap awkwardly on mobile.
- **Root Cause:** `ResponsiveContainer` height locked at 300px and `grid-cols-4` without breakpoints in `InteractiveDashboard.tsx`. Large card padding (`p-8`) inflated vertical spacing.
- **Fix:** Constrain chart inside a responsive-height wrapper, reduce padding to `p-4 md:p-8`, and switch milestone grid to `grid-cols-2 sm:grid-cols-4` with tighter gaps and mobile typography.

### 3. Tab Navigation Visibility
- **Symptom:** Overview/Roadmap/Analysis/Features tabs are truncated and non-scrollable on narrow screens.
- **Root Cause:** Buttons used `flex-1` and minimum width equal to container width; scrollbar hidden by container clipping; no snap points.
- **Fix:** Use `flex-shrink-0` tabs with `min-w-[120px]`, enable horizontal scrolling + `snap-x` behavior, and add `.scrollbar-hide` utility (`src/index.css`).

### 4. Improvement Potential Bar Chart Compression
- **Symptom:** Dual-series bar chart squishes bars and overlaps labels on phones.
- **Root Cause:** Default margins and horizontal axis labels not rotated; legend consumed horizontal space.
- **Fix:** Increase chart height to ~350px, apply custom margins, rotate X-axis labels to `-40°`, downsize legend typography, and reduce outer padding.

### 5. Feature Impact Rows
- **Symptom:** Feature name + progress row overflows horizontally.
- **Root Cause:** Fixed `w-48` name column combined with row-only flex layout.
- **Fix:** Allow column to be full width on mobile and stack rows vertically (`flex-col sm:flex-row`).

### 6. Profile Transformation Cards
- **Symptom:** Sage cards inside transformation path feel oversized and overflow.
- **Root Cause:** Large padding (`p-4`) and fixed font utilities built for desktop.
- **Fix:** Tighten padding (`p-3 sm:p-4`) and shrink fonts to `text-[11px]`/`text-xl` on mobile.

### 7. Home Page CTA Duplication
- **Symptom:** “Ready to Get Started?” block lingered on landing page despite being removed in other sections.
- **Root Cause:** Legacy CTA section retained in `src/pages/LandingPage.tsx`.
- **Fix:** Delete the section entirely to avoid redundant messaging.

---

## Impacted Files
- `src/pages/UserProfile.tsx`
- `src/pages/ReportDetail.tsx`
- `src/components/dashboard/InteractiveDashboard.tsx`
- `src/index.css`
- `src/pages/LandingPage.tsx`

---

## Verification Checklist (post-fix expectations)
- [ ] Profile scores render 5.x / 4.x values (not 50+).
- [ ] Report detail header shows normalized overall score.
- [ ] Tabs scroll horizontally at 375px without truncation.
- [ ] Transformation path cards display in two columns at 375px and four at ≥640px.
- [ ] Improvement Potential bars show full width with readable labels at 375px.
- [ ] Feature impact rows stack vertically on phones without overflow.
- [ ] Landing page no longer renders duplicate CTA block.

---

## Notes
- Supabase still stores scores in the wider 0-100 scale; further backend normalization is optional but not required for display once UI divides by 10.
- Additional QA on real devices is advised once the Vite dev server is available (Chrome emulation currently relied on cached bundle because the live dev server is not running in the agent environment).

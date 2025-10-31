# Report Page Mobile UX Audit & Fix Plan

## Issues Identified (Mobile View - 399px width)

### 1. **Demographics Card - Too Verbose**
**Problem**: 
- Long explanation text takes excessive vertical space
- 4 metric cards in 2x2 grid is cramped
- Confidence percentages add visual noise

**Fix**:
- Collapse explanation text with "Read more" toggle
- Stack metrics vertically on mobile (1 column)
- Make confidence text smaller and lighter
- Reduce padding for mobile

### 2. **Tab Navigation - Cluttered**
**Problem**:
- 7 tabs wrapping onto multiple lines
- Poor visual hierarchy
- Locked tabs (🔒) taking up space

**Fix**:
- Horizontal scroll for tabs on mobile
- Hide locked tabs behind "More" menu on mobile
- Increase touch target size
- Better spacing

### 3. **"Your Facial Aesthetics Journey" - Oversized**
**Problem**:
- H1 heading too large for mobile (text-5xl+)
- Subtitle adds to height
- Takes 1/3 of viewport

**Fix**:
- Reduce to text-3xl on mobile
- Make subtitle smaller (text-sm)
- Tighter spacing

### 4. **Scroll Section (OVERVIEW/ROADMAP/ANALYSIS) - Not Mobile Friendly**
**Problem**:
- 4 buttons in flex-wrap causing poor layout
- No clear indication of scrollability
- Buttons too small for touch

**Fix**:
- Horizontal scroll container
- Snap scrolling
- Better touch targets (min 44px)
- Scroll indicators

### 5. **General Layout Issues**
- Glass cards have too much padding on mobile
- Stats grid (CURRENT/SHORT-TERM/MAX) is cramped
- Charts not responsive enough

## Design Principles to Follow

From DESIGN_SYSTEM.md:
- Font weight: `font-normal` (400) ONLY
- Colors: Black text, sage accents, neutral grays
- Spacing: Reduce py-8/px-6 to py-4/px-4 on mobile
- Typography: Use responsive text sizes (text-2xl sm:text-3xl)
- Clean, minimal aesthetic

## Implementation Plan

### Phase 1: Demographics Card (HIGH PRIORITY)
1. Add responsive grid: `grid-cols-1 sm:grid-cols-2`
2. Add collapsible explanation section
3. Reduce font sizes for mobile
4. Optimize padding: `p-4 sm:p-6`

### Phase 2: Tab Navigation (HIGH PRIORITY)
1. Implement horizontal scroll container
2. Hide locked tabs in dropdown on mobile
3. Add scroll snap points
4. Increase button height to 44px minimum

### Phase 3: Journey Section (MEDIUM PRIORITY)
1. Responsive heading sizes
2. Optimize stat cards layout for mobile
3. Reduce spacing between elements

### Phase 4: Analysis Tabs (MEDIUM PRIORITY)
1. Horizontal scroll with snap
2. Visual scroll indicators
3. Larger touch targets

### Phase 5: General Polish (LOW PRIORITY)
1. Responsive padding throughout
2. Chart optimizations
3. Image sizing improvements

## Files to Modify

1. `src/components/insights/DemographicsSummaryCard.tsx`
2. `src/pages/ReportDetail.tsx`
3. `src/components/ResultsView.tsx` (if needed)

## Testing Checklist

- [ ] Test on iPhone SE (375px)
- [ ] Test on iPhone 12/13 (390px)
- [ ] Test on Android (360px-414px)
- [ ] Test landscape orientation
- [ ] Test with different content lengths
- [ ] Verify touch targets (min 44x44px)
- [ ] Check scroll behavior
- [ ] Validate against design system

## Success Metrics

- Demographics card reduces height by 40% on mobile
- Tab navigation fits in single row with scroll
- Journey heading reduces by 30% vertical space
- All touch targets meet 44px minimum
- Overall page feels less cramped, more breathable

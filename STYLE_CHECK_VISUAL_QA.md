# Style Check Redesign - Visual QA Checklist

## Quick Test Instructions

### 1. Start Development Server
```bash
npm run dev
```

### 2. Navigate to Style Check
- Go to `/style-check` in your browser
- Open browser DevTools (F12)
- Enable device emulation (Ctrl+Shift+M / Cmd+Shift+M)

---

## Visual QA - Mobile First Testing

### ✅ Test 1: Overview Card (Issue #1 - Red Bubble Removed)

**Test at: 360px width**

1. Upload a test outfit image
2. Wait for analysis to complete
3. Locate the Overview section at the top of results

**Expected Results:**
- [ ] Background is **warm neutral** (cream/beige), NOT red
- [ ] Border is subtle (light gray)
- [ ] Small **left accent bar** visible (subtle amber gradient)
- [ ] Text is **left-aligned** and easy to read
- [ ] Verdict badge has neutral colors (white background, not bright)
- [ ] Text contrast passes visual check (dark text on light background)

**Visual Check:**
```
✅ Good: Warm cream background, subtle styling
❌ Bad: Red bubble, loud colors, low contrast
```

**Screenshot Areas:**
- [ ] Full overview card
- [ ] Verdict badge closeup
- [ ] Left accent bar detail

---

### ✅ Test 2: Priority Actions Layout (Issue #2 - Icon Size Fixed)

**Test at: 320px width (smallest common phone)**

1. Scroll to "Priority actions" section
2. Inspect each priority item card

**Expected Results:**
- [ ] Icon badge is **exactly 36x36px** (2.25rem)
- [ ] Icon doesn't push text left or cause wrapping
- [ ] Text fills remaining space naturally
- [ ] Priority badge (High/Medium/Low) fits on one line OR stacks below title on narrow screens
- [ ] No text overlap or cutting off
- [ ] Layout is stable and aligned

**Visual Check:**
```
Before (❌):
[🔴 HUGE ICON    ] Text gets pushed and wr...
                    apps awkwardly

After (✅):
[36px Icon] Text flows naturally and fills
            the available space properly
            [High priority]
```

**Measurement Check (DevTools):**
1. Right-click on icon badge → Inspect
2. Check Computed styles:
   - Width: 36px (2.25rem)
   - Height: 36px (2.25rem)
   - min-width: 36px

**Screenshot Areas:**
- [ ] All three priority items at 320px
- [ ] Priority item at 360px
- [ ] Priority item at 412px

---

### ✅ Test 3: Auto-Hide Header (Issue #3 - Header Behavior)

**Test at: 360px width**

**Part A: Auto-Hide on Load**
1. Refresh the page with results showing
2. Wait and observe header for 3 seconds
3. Count: "1... 2... 3..."

**Expected Results:**
- [ ] Header is visible initially
- [ ] After 3 seconds, header **slides up** smoothly
- [ ] Small **"Show header"** button appears at top center
- [ ] Button is clearly visible and styled nicely

**Part B: Restore Header**
1. Click/tap the "Show header" button

**Expected Results:**
- [ ] Header slides down smoothly
- [ ] "Show header" button disappears
- [ ] Header remains visible (pinned)

**Part C: User Interaction**
1. Refresh page
2. Immediately click anywhere on the header
3. Wait 10 seconds

**Expected Results:**
- [ ] Header stays visible (doesn't auto-hide)
- [ ] User interaction "pins" the header

**Part D: Scroll Behavior**
1. Refresh page
2. Scroll page immediately
3. Observe header

**Expected Results:**
- [ ] Header stays visible during scroll
- [ ] Timer resets with user interaction

**Visual Check:**
```
Timeline:
0s   ▓▓▓▓▓▓▓▓ Header visible
1s   ▓▓▓▓▓▓▓▓ Still visible
2s   ▓▓▓▓▓▓▓▓ Still visible
3s   ░░░░░░░░ Header hidden, [Show header] button appears
```

**Screenshot Areas:**
- [ ] Header visible state
- [ ] Header hidden with mini affordance button
- [ ] Button hover state

---

## Accessibility Testing

### ✅ Test 4: Keyboard Navigation

**Steps:**
1. Tab through all interactive elements
2. Focus should be visible
3. Test mini affordance button

**Expected Results:**
- [ ] Tab reaches "Show header" button when header is hidden
- [ ] Enter or Space activates button
- [ ] Focus indicator is visible (ring around button)
- [ ] All buttons are keyboard accessible

---

### ✅ Test 5: Screen Reader (Optional but Recommended)

**Windows:** Narrator (Win + Ctrl + Enter)  
**Mac:** VoiceOver (Cmd + F5)

**Expected Results:**
- [ ] Overview section announces as "Overview"
- [ ] "Show header" button has descriptive label
- [ ] Header visibility changes are announced
- [ ] All badges have meaningful text

---

### ✅ Test 6: Reduced Motion Preference

**DevTools Steps:**
1. Open DevTools (F12)
2. Press Ctrl+Shift+P (Cmd+Shift+P on Mac)
3. Type "rendering"
4. Select "Show Rendering"
5. Check "Emulate CSS media feature prefers-reduced-motion"
6. Select "reduce"

**Expected Results:**
- [ ] Header does NOT auto-hide
- [ ] Header stays visible permanently
- [ ] No "Show header" button appears

**Reset:**
- Uncheck "Emulate CSS media feature prefers-reduced-motion"

---

### ✅ Test 7: Contrast Check

**Using DevTools:**
1. Right-click on overview card text → Inspect
2. In Elements panel, look for contrast ratio info
3. Should show AA ✓ or AAA ✓

**Using Online Tool:**
1. Go to https://webaim.org/resources/contrastchecker/
2. Enter foreground: #292524 (or inspect actual color)
3. Enter background: #FFF8F0 (or inspect actual color)
4. Check ratio > 4.5:1

**Expected Results:**
- [ ] Overview text: WCAG AA pass (4.5:1 minimum)
- [ ] Priority text: WCAG AA pass
- [ ] Badge text: WCAG AA pass

---

## Responsive Breakpoint Testing

### ✅ Breakpoint 1: 320px (Smallest phone)
- [ ] No horizontal scroll
- [ ] All text readable
- [ ] Icons are 36px
- [ ] Badge stacks below title
- [ ] Touch targets ≥ 44px

### ✅ Breakpoint 2: 360px (Common phone)
- [ ] Spacing comfortable
- [ ] Text not cramped
- [ ] Layout stable

### ✅ Breakpoint 3: 412px (Large phone)
- [ ] Badge may display inline
- [ ] More breathing room
- [ ] Hierarchy clear

### ✅ Breakpoint 4: 768px (Tablet)
- [ ] Desktop padding applied
- [ ] Badge inline on most items
- [ ] Two-column layout works

---

## Browser Compatibility

Test in:
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

**Note:** Backdrop filters may not work in older browsers. Check that backgrounds are still readable.

---

## Performance Check

### Using DevTools:
1. Open DevTools → Performance
2. Click Record
3. Wait for header auto-hide animation
4. Stop recording

**Expected Results:**
- [ ] Animation runs at 60fps
- [ ] No layout thrashing
- [ ] No long tasks > 50ms

### Low-End Device Test:
1. DevTools → Performance
2. CPU throttling: 6x slowdown
3. Test header animation

**Expected Results:**
- [ ] Animation still smooth (may be slower but no jank)
- [ ] No dropped frames

---

## Final Checks

### Visual Polish
- [ ] All spacing is consistent
- [ ] Colors match design system
- [ ] Borders are subtle
- [ ] Shadows are soft
- [ ] Alignment is perfect

### Functionality
- [ ] All features work on mobile
- [ ] No console errors
- [ ] No visual bugs
- [ ] Smooth animations

### Accessibility
- [ ] Keyboard navigation works
- [ ] Focus indicators visible
- [ ] Contrast passes
- [ ] Motion preferences respected

---

## Sign-Off

**Tester:** ___________________  
**Date:** ___________________  
**Browser:** ___________________  
**Device:** ___________________  

**Overall Assessment:**
- [ ] ✅ Ready to deploy
- [ ] ⚠️ Minor issues found (document below)
- [ ] ❌ Major issues found (do not deploy)

**Notes:**
_____________________________________________
_____________________________________________
_____________________________________________

---

## Quick Debug Tips

### Issue: "Header not hiding"
- Check console for errors
- Verify `prefers-reduced-motion` is not enabled
- Check if user interacted with header

### Issue: "Icon too large/small"
- Inspect element → Computed styles
- Should be exactly 2.25rem (36px)

### Issue: "Text overlapping"
- Check if `min-width: 0` is applied
- Verify flex container has proper gap

### Issue: "Background still red"
- Hard refresh (Ctrl+Shift+R / Cmd+Shift+R)
- Clear browser cache
- Check if old CSS is cached

---

**Quick Test Completed:** YES / NO  
**Ready for Production:** YES / NO

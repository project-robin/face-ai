# FACE│SCIENT Design System - Quick Reference

## 🎨 Color Palette

### Primary Colors
```css
--sage-50: #f6f6f5;    /* Lightest sage for backgrounds */
--sage-100: #989990;   /* Main sage for accents and hero text */
--black: #000000;      /* Primary text and CTAs */
--white: #ffffff;      /* Clean backgrounds */
```

### Neutral Scale
```css
--neutral-50: #fafafa;
--neutral-100: #f5f5f5;
--neutral-600: #737373;  /* Secondary text */
--neutral-700: #404040;
--neutral-800: #262626;
--neutral-900: #171717;
```

### Border Colors
```css
border-gray-300: #d4d4d8;  /* Main border color */
```

---

## 📝 Typography

### Font Settings
- **Font Family:** System font stack (Inter/SF Pro)
- **Font Weight:** `font-normal` (400) - ONLY weight used
- **Never use:** `font-bold`, `font-semibold`, `font-medium`, `font-light`

### Heading Sizes
```jsx
// Hero (Homepage)
text-5xl sm:text-6xl md:text-7xl lg:text-8xl

// Section Headings
text-4xl sm:text-5xl md:text-6xl

// Sub-headings
text-3xl sm:text-4xl

// Card Titles
text-lg to text-2xl

// Body
text-base sm:text-lg

// Small Text
text-sm to text-xs
```

### Typography Utilities
```jsx
tracking-tight    // For large headings
tracking-wider    // For uppercase labels
leading-relaxed   // For body text
uppercase         // For section labels
```

---

## 🎯 Layout Patterns

### Container Widths
```jsx
max-w-7xl  // Results page, wide content
max-w-6xl  // Homepage sections, standard width
max-w-4xl  // Upload section, medium width
max-w-2xl  // Error messages, narrow content
```

### Section Spacing
```jsx
py-26      // Major section vertical padding
py-16      // Medium section spacing
py-12      // Minor section spacing
px-6       // Horizontal padding (mobile-friendly)
```

### Grid Layouts
```jsx
// 3-column responsive
grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6

// 2-column responsive
grid grid-cols-1 md:grid-cols-2 gap-8

// Feature cards
grid grid-cols-1 md:grid-cols-2 gap-6
```

---

## 🎴 Component Patterns

### Card - Muse Style
```jsx
<div className="card-muse p-8">
  {/* Content */}
</div>

// CSS for .card-muse:
.card-muse {
  background: white;
  border: 1px solid #d4d4d8;
  border-radius: 0.375rem;
  transition: all 0.3s;
}
```

### Buttons
```jsx
// Primary CTA
<button className="px-6 py-3 bg-black hover:bg-neutral-900 text-white font-normal rounded-sm transition-all duration-300">
  Primary Action
</button>

// Secondary
<button className="px-6 py-2 bg-white text-black border border-gray-300 font-normal rounded-sm hover:bg-neutral-50 transition-all duration-300">
  Secondary Action
</button>
```

### Section Headers
```jsx
<div className="text-center mb-16">
  <p className="text-xs uppercase tracking-wider text-neutral-600 mb-4">
    SECTION LABEL
  </p>
  <h2 className="text-4xl sm:text-5xl font-normal text-black mb-6 tracking-tight">
    Section Heading
  </h2>
  <p className="text-base text-neutral-600 max-w-2xl mx-auto">
    Section description text
  </p>
</div>
```

### Stat Display
```jsx
<div className="text-center">
  <p className="text-5xl sm:text-6xl font-normal text-black mb-3">
    50+
  </p>
  <p className="text-base text-neutral-600">
    Label Text
  </p>
</div>
```

---

## ✨ Animation Patterns

### GSAP Scroll Trigger (Homepage & Results)
```javascript
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

useEffect(() => {
  gsap.fromTo(
    '.fade-in-section',
    { opacity: 0, y: 60 },
    {
      opacity: 1,
      y: 0,
      duration: 1,
      stagger: 0.2,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.fade-in-section',
        start: 'top 80%',
        toggleActions: 'play none none reverse',
      },
    }
  );

  return () => {
    ScrollTrigger.getAll().forEach(trigger => trigger.kill());
  };
}, []);
```

### Framer Motion (Page Entrances)
```javascript
import { motion } from 'framer-motion';

<motion.div
  initial={{ opacity: 0, y: 30 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.8 }}
>
  {/* Content */}
</motion.div>
```

### Animation Classes
```jsx
// For GSAP scroll animations
className="fade-in-section"     // Sections that fade in on scroll
className="feature-card"        // Feature cards with stagger
className="results-fade-in"     // Results page sections
className="feature-item"        // Individual result items
```

---

## 🏗️ Page Templates

### Full-Screen Hero Section
```jsx
<section className="min-h-screen flex flex-col items-center justify-center relative px-6 py-16">
  {/* Background layer */}
  <div className="absolute inset-0 w-full h-full -z-10">
    {/* Gradient or animation */}
  </div>
  
  {/* Content */}
  <div className="max-w-5xl mx-auto text-center space-y-12">
    <span className="text-xs uppercase tracking-wider text-neutral-600">
      Badge
    </span>
    <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-normal text-sage-100 tracking-tight">
      Hero Heading
    </h1>
    <p className="text-base sm:text-lg text-black">
      Subtitle text
    </p>
  </div>
</section>
```

### Content Section
```jsx
<section className="fade-in-section py-26 px-6">
  <div className="max-w-6xl mx-auto">
    {/* Section header */}
    <div className="text-center mb-16">
      <p className="text-xs uppercase tracking-wider text-neutral-600 mb-4">
        Label
      </p>
      <h2 className="text-4xl sm:text-5xl font-normal text-black mb-6 tracking-tight">
        Section Title
      </h2>
    </div>
    
    {/* Content grid */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {/* Cards */}
    </div>
  </div>
</section>
```

---

## 🎭 Special Effects

### Sage Background Section
```jsx
<section className="py-26 px-6 bg-sage-50 relative overflow-hidden">
  {/* Decorative elements */}
  <div className="absolute top-10 left-10 w-32 h-32 bg-white/30 rounded-full blur-3xl" />
  <div className="absolute bottom-10 right-10 w-40 h-40 bg-neutral-900/5 rounded-full blur-3xl" />
  
  {/* Content */}
  <div className="relative z-10">
    {/* Your content */}
  </div>
</section>
```

### Scroll Indicator
```jsx
<motion.div
  animate={{ y: [0, 8, 0] }}
  transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
  className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
>
  <span className="text-xs text-neutral-600 font-normal">Scroll</span>
  <ArrowDown className="w-5 h-5 text-neutral-600" />
</motion.div>
```

### Pulse Animation
```css
/* Already defined in index.css */
@keyframes pulse {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(1.05); }
}

/* Apply to element */
style={{ animation: 'pulse 8s ease-in-out infinite' }}
```

---

## 📱 Responsive Breakpoints

### Tailwind Breakpoints
```jsx
sm: 640px   // Small tablets
md: 768px   // Tablets
lg: 1024px  // Desktop
xl: 1280px  // Large desktop
2xl: 1536px // Extra large
```

### Common Responsive Patterns
```jsx
// Hidden on mobile, visible on desktop
className="hidden md:flex"

// Full width on mobile, constrained on desktop
className="w-full md:w-auto"

// Stack on mobile, grid on desktop
className="flex flex-col md:grid md:grid-cols-2"
```

---

## ♿ Accessibility

### Required Patterns
```jsx
// Screen reader text
<span className="sr-only">Description for screen readers</span>

// ARIA labels
<div role="img" aria-label="Descriptive label">🏛️</div>

// Navigation
<nav role="navigation">
  {/* Nav items */}
</nav>

// Live regions for route changes
<div aria-live="polite" role="status" className="sr-only">
  Route change announcement
</div>
```

---

## 🚫 Don'ts

### Typography Don'ts
- ❌ Never use `font-bold`, `font-semibold`, `font-medium`
- ❌ No multiple font weights on same page
- ❌ Avoid excessive text decoration

### Color Don'ts
- ❌ No bright, saturated colors
- ❌ No gradients on text (except hero)
- ❌ Avoid colored backgrounds on cards

### Layout Don'ts
- ❌ No heavy box-shadows
- ❌ No rounded-lg or rounded-full on cards
- ❌ Avoid cramped spacing

### Animation Don'ts
- ❌ No jarring or fast animations
- ❌ No excessive motion
- ❌ Don't animate on every interaction

---

## ✅ Dos

### Typography Dos
- ✅ Use single weight (normal) consistently
- ✅ Large, impactful headings
- ✅ Generous line-height for body text

### Color Dos
- ✅ Stick to sage, black, white, neutrals
- ✅ Use sage sparingly as accent
- ✅ Keep backgrounds clean

### Layout Dos
- ✅ Generous white space
- ✅ Simple borders (1px, gray-300)
- ✅ Consistent padding rhythm

### Animation Dos
- ✅ Smooth, subtle scroll effects
- ✅ Staggered entrance animations
- ✅ Clean up ScrollTriggers on unmount

---

## 🔍 Quick Checklist

Before committing new code:
- [ ] Only `font-normal` used?
- [ ] Colors from sage/black/white/neutral palette?
- [ ] Consistent spacing (py-26, px-6)?
- [ ] Borders are `border-gray-300`?
- [ ] GSAP animations cleaned up in useEffect?
- [ ] Responsive classes added?
- [ ] Accessibility labels present?
- [ ] Hover states subtle and smooth?

---

**This is your complete design system reference for maintaining consistency throughout FACE│SCIENT v2.**

# Visual Box Relationship Diagrams
## FACE│SCIENT v2 Layout Structure

---

## 1. OVERALL PAGE STRUCTURE

```
┌─────────────────────────────────────────────────────────┐
│  <body> Full Viewport (1536×2277px)                     │
│  ┌───────────────────────────────────────────────────┐  │
│  │ #root <div>                                       │  │
│  │ ┌─────────────────────────────────────────────┐   │  │
│  │ │ .min-h-screen.bg-white                      │   │  │
│  │ │                                             │   │  │
│  │ │ ┌─────────────────────────────────────┐     │   │  │
│  │ │ │ <nav> FIXED (z-60) 1536×69px       │     │   │  │
│  │ │ │ position: fixed, top: 0             │     │   │  │
│  │ │ │ bg-white/80 + backdrop-blur         │     │   │  │
│  │ │ └─────────────────────────────────────┘     │   │  │
│  │ │                                             │   │  │
│  │ │ ┌─────────────────────────────────────┐     │   │  │
│  │ │ │ .pt-16 (64px offset)                │     │   │  │
│  │ │ │                                     │     │   │  │
│  │ │ │ ┌─────────────────────────────┐     │     │   │  │
│  │ │ │ │ PAGE CONTENT                │     │     │   │  │
│  │ │ │ │ (Hero, Sections, etc.)      │     │     │   │  │
│  │ │ │ │                             │     │     │   │  │
│  │ │ │ │ Height: Variable            │     │     │   │  │
│  │ │ │ └─────────────────────────────┘     │     │   │  │
│  │ │ └─────────────────────────────────────┘     │   │  │
│  │ │                                             │   │  │
│  │ │ ┌─────────────────────────────────────┐     │   │  │
│  │ │ │ <footer> 1536×117px                 │     │   │  │
│  │ │ │ mt-20 + py-12                       │     │   │  │
│  │ │ └─────────────────────────────────────┘     │   │  │
│  │ └─────────────────────────────────────────────┘   │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

**Key Relationships:**
- Navigation is **removed from document flow** (position: fixed)
- Content requires **64px top padding** to prevent overlap
- Footer uses **80px top margin** for spacing from content

---

## 2. NAVIGATION STRUCTURE

### Desktop View (≥768px)

```
┌───────────────────────────────────────────────────────────────┐
│ <nav> Full Width with Backdrop Blur                          │
│ ┌───────────────────────────────────────────────────────────┐ │
│ │ .max-w-7xl.mx-auto (1280px centered)                      │ │
│ │ padding: 16px 24px                                        │ │
│ │                                                           │ │
│ │ ┌──────────────────┐               ┌──────────────────┐  │ │
│ │ │ Logo (Link)      │               │ Menu Container   │  │ │
│ │ │ "FACE│SCIENT"    │ ← space → │ .hidden.md:flex  │  │ │
│ │ │                  │   auto    │ gap-1 (4px)      │  │ │
│ │ │ Width: min-content│             │                  │  │ │
│ │ └──────────────────┘               │ ┌────┐ ┌─────┐  │  │ │
│ │                                    │ │Link││Link │  │  │ │
│ │                                    │ └────┘ └─────┘  │  │ │
│ │                                    │ ┌────┐ ┌─────┐  │  │
│ │                                    │ │Link││ Btn │  │  │ │
│ │                                    │ └────┘ └─────┘  │  │ │
│ │                                    └──────────────────┘  │ │
│ │                                    Width: min-content   │ │
│ │                                                           │ │
│ │ Layout: display: flex, justify-content: space-between    │ │
│ │         align-items: center                              │ │
│ └───────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────┘
```

### Mobile View (<768px)

```
┌─────────────────────────────────────────────┐
│ <nav> Full Width                            │
│ ┌─────────────────────────────────────────┐ │
│ │ .max-w-7xl.mx-auto                      │ │
│ │ padding: 16px 24px                      │ │
│ │                                         │ │
│ │ ┌──────────────┐        ┌────────────┐ │ │
│ │ │ Logo         │ ← → │ ☰ Hamburger│ │ │
│ │ │              │ space  │ (.md:hidden)│ │
│ │ └──────────────┘        └────────────┘ │ │
│ │                                         │ │
│ └─────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
        │
        │ Triggers MobileNav component
        ↓
┌─────────────────────────────────────────────┐
│ Slide-in Menu (Separate component)         │
│ Position: fixed/absolute overlay           │
└─────────────────────────────────────────────┘
```

**Layout Mechanism:**
- **Flexbox** with `justify-content: space-between` pushes items to edges
- **Conditional rendering** via `.hidden.md:flex` switches menu types
- **No wrapping** - items stay on single line

---

## 3. HERO SECTION STRUCTURE

```
┌─────────────────────────────────────────────────────────────┐
│ <section> min-h-screen (Full Viewport Height)              │
│ display: flex, flex-direction: column                       │
│ align-items: center, justify-content: center                │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Background Layer (absolute, inset-0, z: -10)            │ │
│ │ ┌───────────────────────────────────────────────────┐   │ │
│ │ │ Gradient Overlay 1 (from-white/80 via to-white/80)│   │ │
│ │ └───────────────────────────────────────────────────┘   │ │
│ │ ┌───────────────────────────────────────────────────┐   │ │
│ │ │ Gradient Overlay 2 (neutral-100 + sage-50)        │   │ │
│ │ │ Contains animated radial gradients                │   │ │
│ │ └───────────────────────────────────────────────────┘   │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│            ┌─────────────────────────────┐                  │
│            │ Content Container           │                  │
│            │ .max-w-5xl (768px)          │                  │
│            │ .mx-auto.text-center        │                  │
│            │ .space-y-12 (48px gaps)     │                  │
│            │                             │                  │
│            │ ┌─────────────────────────┐ │                  │
│            │ │ Badge (inline-block)    │ │                  │
│            │ │ "AI-POWERED ANALYSIS"   │ │                  │
│            │ └─────────────────────────┘ │                  │
│            │         ↕ 48px              │                  │
│            │ ┌─────────────────────────┐ │                  │
│            │ │ <h1> Heading            │ │                  │
│            │ │ 768×288px               │ │                  │
│            │ │ "The Future of..."      │ │                  │
│            │ └─────────────────────────┘ │                  │
│            │         ↕ 48px              │                  │
│            │ ┌─────────────────────────┐ │                  │
│            │ │ <p> Subtitle            │ │                  │
│            │ │ max-w-3xl (nested)      │ │                  │
│            │ └─────────────────────────┘ │                  │
│            │         ↕ 48px              │                  │
│            │ ┌─────────────────────────┐ │                  │
│            │ │ Button Group            │ │                  │
│            │ │ flex-col sm:flex-row    │ │                  │
│            │ │ ┌─────┐  ┌─────┐        │ │                  │
│            │ │ │ Btn │  │ Btn │        │ │                  │
│            │ │ └─────┘  └─────┘        │ │                  │
│            │ └─────────────────────────┘ │                  │
│            └─────────────────────────────┘                  │
│                                                             │
│            ┌─────────────────────────────┐                  │
│            │ Scroll Indicator            │                  │
│            │ (absolute, bottom-8)        │                  │
│            │     "Learn More"            │                  │
│            │         ↓                   │                  │
│            └─────────────────────────────┘                  │
└─────────────────────────────────────────────────────────────┘
```

**Containing Relationships:**
1. **Section** is the positioning context for:
   - Background layers (absolute)
   - Scroll indicator (absolute)
2. **Content container** centers horizontally via mx-auto
3. **Children** of content use `space-y-12` for 48px gaps
4. **Button group** changes from column to row at `sm` breakpoint

---

## 4. FEATURE CARD LAYOUT (Current & Proposed)

### Current Implementation (Problematic)

```
┌─────────────────────────────────────────────────────────┐
│ <section> py-16 px-6                                    │
│ ┌─────────────────────────────────────────────────────┐ │
│ │ .max-w-6xl.mx-auto (1152px centered)                │ │
│ │                                                     │ │
│ │ ┌─────────────────────────────────────────────────┐ │ │
│ │ │ Header (.text-center.mb-16)                     │ │ │
│ │ │ "FEATURES" + "Science-Backed Analysis"          │ │ │
│ │ └─────────────────────────────────────────────────┘ │ │
│ │                                                     │ │
│ │ ⚠️ NO EXPLICIT CONTAINER FOR CARDS ⚠️               │ │
│ │                                                     │ │
│ │ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ │ │
│ │ │ Card 1       │ │ Card 2       │ │ Card 3       │ │ │
│ │ │ .glass-card  │ │ .glass-card  │ │ .glass-card  │ │ │
│ │ │              │ │              │ │              │ │ │
│ │ │ Display:     │ │ Display:     │ │ Display:     │ │ │
│ │ │ block?       │ │ block?       │ │ block?       │ │ │
│ │ │ inline-block?│ │ inline-block?│ │ inline-block?│ │ │
│ │ └──────────────┘ └──────────────┘ └──────────────┘ │ │
│ │                                                     │ │
│ │ Result: Unpredictable layout on resize             │ │
│ └─────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### Proposed Grid Implementation

```
┌─────────────────────────────────────────────────────────────────┐
│ <section> py-16 px-6                                            │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ .max-w-6xl.mx-auto (1152px centered)                        │ │
│ │                                                             │ │
│ │ ┌─────────────────────────────────────────────────────────┐ │ │
│ │ │ Header (.text-center.mb-16)                             │ │ │
│ │ └─────────────────────────────────────────────────────────┘ │ │
│ │                                                             │ │
│ │ ✅ Grid Container (.grid.grid-cols-1.md:grid-cols-2         │ │
│ │                   .lg:grid-cols-4.gap-6)                    │ │
│ │ ┌─────────────────────────────────────────────────────────┐ │ │
│ │ │                                                         │ │ │
│ │ │  Desktop (≥1024px): 4 columns                           │ │ │
│ │ │  ┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐               │ │ │
│ │ │  │ Card1 │ │ Card2 │ │ Card3 │ │ Card4 │               │ │ │
│ │ │  │       │ │       │ │       │ │       │               │ │ │
│ │ │  └───────┘ └───────┘ └───────┘ └───────┘               │ │ │
│ │ │  ← 24px gap → ← 24px → ← 24px →                         │ │ │
│ │ │                                                         │ │ │
│ │ │  Tablet (768-1023px): 2 columns                         │ │ │
│ │ │  ┌──────────────┐ ┌──────────────┐                      │ │ │
│ │ │  │ Card 1       │ │ Card 2       │                      │ │ │
│ │ │  └──────────────┘ └──────────────┘                      │ │ │
│ │ │  ┌──────────────┐ ┌──────────────┐                      │ │ │
│ │ │  │ Card 3       │ │ Card 4       │                      │ │ │
│ │ │  └──────────────┘ └──────────────┘                      │ │ │
│ │ │                                                         │ │ │
│ │ │  Mobile (<768px): 1 column                              │ │ │
│ │ │  ┌─────────────────────────┐                            │ │ │
│ │ │  │ Card 1                  │                            │ │ │
│ │ │  └─────────────────────────┘                            │ │ │
│ │ │  ┌─────────────────────────┐                            │ │ │
│ │ │  │ Card 2                  │                            │ │ │
│ │ │  └─────────────────────────┘                            │ │ │
│ │ │  ┌─────────────────────────┐                            │ │ │
│ │ │  │ Card 3                  │                            │ │ │
│ │ │  └─────────────────────────┘                            │ │ │
│ │ │  ┌─────────────────────────┐                            │ │ │
│ │ │  │ Card 4                  │                            │ │ │
│ │ │  └─────────────────────────┘                            │ │ │
│ │ │                                                         │ │ │
│ │ └─────────────────────────────────────────────────────────┘ │ │
│ └─────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

**Grid Behavior:**
- **Auto-reflow** based on grid-template-columns
- **Equal column widths** via `1fr` unit
- **Consistent gaps** via `gap-6` (24px)
- **Predictable wrapping** at defined breakpoints

---

## 5. INDIVIDUAL CARD STRUCTURE

```
┌───────────────────────────────────────┐
│ .glass-card                           │
│ padding: 20px (md:24px, lg:32px)      │
│ border-radius: 16px (rounded-2xl)     │
│                                       │
│ ┌───────────────────────────────────┐ │
│ │ Icon Container                    │ │
│ │ 48×48px                           │ │
│ │ ┌───┐                             │ │
│ │ │ 🛡 │                             │ │
│ │ └───┘                             │ │
│ └───────────────────────────────────┘ │
│             ↕ margin                  │
│ ┌───────────────────────────────────┐ │
│ │ <h3> Title                        │ │
│ │ "Scientific Accuracy"             │ │
│ │ font-size: 1.5rem                 │ │
│ └───────────────────────────────────┘ │
│             ↕ margin                  │
│ ┌───────────────────────────────────┐ │
│ │ <p> Description                   │ │
│ │ "Based on Farkas..."              │ │
│ │ color: neutral-600                │ │
│ └───────────────────────────────────┘ │
│                                       │
└───────────────────────────────────────┘
    ↑
    All children flow vertically
    No explicit gap - uses natural margins
```

**Issue:** No explicit vertical spacing between children

**Recommendation:**
```jsx
<div className="glass-card space-y-4">
  <IconWrapper />
  <h3>{title}</h3>
  <p>{description}</p>
</div>
```

---

## 6. AUTHENTICATION PAGE LAYOUT

```
┌───────────────────────────────────────────────────────┐
│ <div> min-h-screen bg-white                           │
│ display: flex, align-items: center, justify-content:  │
│ center                                                │
│                                                       │
│                ┌───────────────────┐                  │
│                │ Vertically &      │                  │
│                │ Horizontally      │                  │
│                │ Centered          │                  │
│                │                   │                  │
│                │ .max-w-md (448px) │                  │
│                │                   │                  │
│                │ ┌───────────────┐ │                  │
│                │ │ Header        │ │                  │
│                │ │ .text-center  │ │                  │
│                │ │ .mb-8 (32px)  │ │                  │
│                │ │               │ │                  │
│                │ │ <h1>          │ │                  │
│                │ │ "Welcome Back"│ │                  │
│                │ │               │ │                  │
│                │ │ <p> subtitle  │ │                  │
│                │ └───────────────┘ │                  │
│                │        ↕ 32px     │                  │
│                │ ┌───────────────┐ │                  │
│                │ │ Form Card     │ │                  │
│                │ │ .bg-white     │ │                  │
│                │ │ .border       │ │                  │
│                │ │ .rounded-lg   │ │                  │
│                │ │ .p-8 (32px)   │ │                  │
│                │ │               │ │                  │
│                │ │ ┌───────────┐ │ │                  │
│                │ │ │ <form>    │ │ │                  │
│                │ │ │ .space-y-6│ │ │                  │
│                │ │ │ (24px gaps)│ │ │                  │
│                │ │ │           │ │ │                  │
│                │ │ │ Input 1   │ │ │                  │
│                │ │ │  ↕ 24px   │ │ │                  │
│                │ │ │ Input 2   │ │ │                  │
│                │ │ │  ↕ 24px   │ │ │                  │
│                │ │ │ Button    │ │ │                  │
│                │ │ │  ↕ 24px   │ │ │                  │
│                │ │ │ Divider   │ │ │                  │
│                │ │ │  ↕ 24px   │ │ │                  │
│                │ │ │ OAuth Btn │ │ │                  │
│                │ │ │  ↕ 24px   │ │ │                  │
│                │ │ │ Footer    │ │ │                  │
│                │ │ └───────────┘ │ │                  │
│                │ └───────────────┘ │                  │
│                └───────────────────┘                  │
│                                                       │
└───────────────────────────────────────────────────────┘
```

**Perfect Centering Mechanism:**
```css
Parent: {
  display: flex;
  align-items: center;     /* Vertical center */
  justify-content: center; /* Horizontal center */
  min-height: 100vh;       /* Full viewport */
}
```

Child automatically centers regardless of its height.

---

## 7. FORM INPUT STRUCTURE (With Icon)

```
┌─────────────────────────────────────────┐
│ .space-y-2 (8px between label & input) │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ <label> "Email"                     │ │
│ │ display: block                      │ │
│ └─────────────────────────────────────┘ │
│              ↕ 8px                      │
│ ┌─────────────────────────────────────┐ │
│ │ Input Wrapper                       │ │
│ │ .relative (positioning context)     │ │
│ │                                     │ │
│ │ ┌─────────────────────────────────┐ │ │
│ │ │ <Icon>                          │ │ │
│ │ │ position: absolute              │ │ │
│ │ │ left: 12px                      │ │ │
│ │ │ top: 50% (translateY -50%)      │ │ │
│ │ │     📧                           │ │ │
│ │ └─────────────────────────────────┘ │ │
│ │                                     │ │
│ │ ┌─────────────────────────────────┐ │ │
│ │ │ <input>                         │ │ │
│ │ │ padding-left: 40px (pl-10)      │ │ │
│ │ │ width: 100%                     │ │ │
│ │ │                                 │ │ │
│ │ │    [user input starts here...] │ │ │
│ │ └─────────────────────────────────┘ │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

**Positioning Flow:**
1. Wrapper creates positioning context (`.relative`)
2. Icon positioned absolutely inside wrapper
3. Input has left padding to avoid overlap with icon
4. Text starts after icon (40px from left)

---

## 8. RESPONSIVE TRANSFORMATION DIAGRAM

### Hero Buttons: Mobile → Desktop

```
Mobile (<640px):
┌────────────────────────┐
│ flex-direction: column │
│                        │
│ ┌────────────────────┐ │
│ │ Get Started Free   │ │
│ └────────────────────┘ │
│          ↕ 16px        │
│ ┌────────────────────┐ │
│ │ Sign In            │ │
│ └────────────────────┘ │
└────────────────────────┘

Desktop (≥640px):
┌──────────────────────────────────────┐
│ flex-direction: row                  │
│                                      │
│ ┌────────────────┐ ┌──────────────┐ │
│ │ Get Started    │ │ Sign In      │ │
│ │ Free           │ │              │ │
│ └────────────────┘ └──────────────┘ │
│      ← 16px gap →                   │
└──────────────────────────────────────┘
```

**Transformation:** `flex-col sm:flex-row` changes flex-direction

---

## 9. Z-INDEX LAYER DIAGRAM

```
Layer 60 (Top)  ┌────────────────────────────┐
                │ Fixed Navigation           │
                │ backdrop-blur + bg-white/80│
                └────────────────────────────┘

Layer 50        Available for modals/overlays

Layer 40        Available

Layer 30        Available

Layer 20        Available

Layer 10        Available

Layer 0 (Base)  ┌────────────────────────────┐
                │ Normal Document Flow       │
                │ Sections, cards, content   │
                └────────────────────────────┘

Layer -10       ┌────────────────────────────┐
                │ Background decorations     │
                │ Gradients, patterns        │
                └────────────────────────────┘
```

**Stacking Order:**
1. Background layers always behind content (-z-10)
2. Content in normal flow (z-index: auto)
3. Navigation always on top (z-60)
4. Room for modals/dropdowns (50-59)

---

## 10. SPACING SCALE VISUALIZATION

```
Gap Values (used in gap-* and space-*):

gap-1  =  4px   ▌
gap-2  =  8px   ▌▌
gap-3  = 12px   ▌▌▌
gap-4  = 16px   ▌▌▌▌          ← Base unit
gap-6  = 24px   ▌▌▌▌▌▌        ← Standard gap
gap-8  = 32px   ▌▌▌▌▌▌▌▌
gap-12 = 48px   ▌▌▌▌▌▌▌▌▌▌▌▌  ← Section spacing
gap-16 = 64px   ▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌

Usage Examples:
gap-1  → Navigation menu items
gap-4  → Button group, form elements
gap-6  → Feature cards, grid items
space-y-12 → Hero section content
py-16  → Section padding
```

---

## 11. CONTENT WIDTH CONSTRAINTS

```
Mobile (Default):
┌─────────────────────────────────────┐
│ Viewport Width (375px - 768px)      │
│ padding: 24px each side             │
│                                     │
│   ┌─────────────────────────────┐   │
│   │ Content fills available     │   │
│   │ space minus padding         │   │
│   │ (327px - 720px)            │   │
│   └─────────────────────────────┘   │
│                                     │
└─────────────────────────────────────┘

Desktop:
┌────────────────────────────────────────────────┐
│ Viewport Width (≥768px)                        │
│                                                │
│     ┌────────────────────────────────┐         │
│     │ .max-w-7xl (1280px max)        │         │
│     │ Navigation                     │         │
│     └────────────────────────────────┘         │
│                                                │
│          ┌──────────────────────┐              │
│          │ .max-w-6xl (1152px)  │              │
│          │ Feature sections     │              │
│          └──────────────────────┘              │
│                                                │
│               ┌──────────────┐                 │
│               │ .max-w-5xl   │                 │
│               │ Hero (768px) │                 │
│               └──────────────┘                 │
│                                                │
│                   ┌──────┐                     │
│                   │max-w │                     │
│                   │-md   │                     │
│                   │(448) │                     │
│                   └──────┘                     │
└────────────────────────────────────────────────┘

All centered via mx-auto
```

**Issue:** Inconsistent max-widths create misaligned sections

---

## 12. FOOTER STRUCTURE

```
┌─────────────────────────────────────────────────────┐
│ <footer>                                            │
│ mt-20 (80px margin from content above)              │
│ py-12 (48px vertical padding)                       │
│ border-top                                          │
│ bg-neutral-100                                      │
│                                                     │
│ ┌─────────────────────────────────────────────────┐ │
│ │ .container.mx-auto.px-4                         │ │
│ │                                                 │ │
│ │ ┌─────────────────────────────────────────────┐ │ │
│ │ │ .flex.flex-col.md:flex-row                  │ │ │
│ │ │ .justify-between.items-center.gap-4         │ │ │
│ │ │                                             │ │ │
│ │ │ Mobile (<768px):                            │ │ │
│ │ │ ┌─────────────────────────────────────┐     │ │ │
│ │ │ │ © 2025 FACE│SCIENT v2               │     │ │ │
│ │ │ └─────────────────────────────────────┘     │ │ │
│ │ │              ↕ 16px                         │ │ │
│ │ │ ┌─────────────────────────────────────┐     │ │ │
│ │ │ │ Privacy | Terms | Contact           │     │ │ │
│ │ │ └─────────────────────────────────────┘     │ │ │
│ │ │                                             │ │ │
│ │ │ Desktop (≥768px):                           │ │ │
│ │ │ ┌──────────────┐    ┌──────────────────┐   │ │ │
│ │ │ │ © 2025 FACE  │ ←→ │ Privacy | Terms  │   │ │ │
│ │ │ │ │SCIENT v2   │    │ | Contact        │   │ │ │
│ │ │ └──────────────┘    └──────────────────┘   │ │ │
│ │ └─────────────────────────────────────────────┘ │ │
│ └─────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

---

## KEY TAKEAWAYS

### ✅ Well-Structured Relationships:
1. **Fixed nav + offset content** prevents overlap
2. **Flexbox centering** for authentication pages
3. **Max-width + mx-auto** for centered content
4. **space-y-* utilities** for vertical rhythm
5. **Responsive flex-direction** for button groups

### ⚠️ Areas Needing Structure:
1. **Feature cards** need explicit grid container
2. **Inconsistent max-widths** across sections
3. **Card children** need explicit vertical spacing
4. **No tablet-specific** optimizations

### 🔧 Recommended Grid Pattern:
```jsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
  {items.map(item => <Card key={item.id} {...item} />)}
</div>
```

This ensures **predictable, balanced reordering** at all viewport sizes.

---

**Document Purpose:** Visual reference for understanding box relationships and spatial flow in FACE│SCIENT v2 UI

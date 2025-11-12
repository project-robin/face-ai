# Style Check Citation Fix & UI/UX Redesign
## Comprehensive Solution Plan

**Date:** 2025-11-11  
**Status:** Implementation Ready  
**Priority:** HIGH

---

## Executive Summary

This document addresses two critical issues with the Style Check feature:

1. **Citation Mismatch Problem**: The RAG system is citing irrelevant sources (e.g., showing "Hairstyle Guide" for clothing recommendations)
2. **UI/UX Enhancement**: The results page needs a modern, card-based, category-specific interface with Framer Motion animations

### Root Cause Analysis

After deep analysis of the codebase and backend logs, the **root cause** is:

**The File Search tool is retrieving chunks from multiple style guide PDFs but NOT preserving document-level metadata to map which specific guide (Hairstyle vs. Clothing vs. Accessories) each chunk came from.**

#### Evidence from Backend Logs:
```
[GEMINI-CLIENT] Response: {
  textLength: 5176,
  hasGroundingMetadata: true,
  groundingChunksCount: 25,  // ← 25 chunks retrieved
  hasSearchEntryPoint: false,
  hasRetrievalMetadata: false
}
[GEMINI-CLIENT] Extracted 25 citations from grounding metadata
```

The system retrieves 25 chunks but when extracting citations, it's using generic titles like "Style Guide" or defaulting to the first file's `displayName`, causing:
- Clothing recommendations citing "Hairstyle Guide.pdf"  
- Hairstyle recommendations citing "Clothing Style Guide.pdf"  
- Generic "Style Guide" citations with no domain specificity

---

## Problem Breakdown

### Problem 1: Citation Logic Issues

**Current Flow:**
```
User uploads outfit photo
  ↓
Backend calls generateWithFileSearch() with File Search tool
  ↓
Gemini searches across ALL PDFs in store (Hairstyle Guide, Clothing Guide, etc.)
  ↓
Returns 25 chunks with grounding metadata
  ↓
extractCitations() tries to parse citations
  ↓
❌ ISSUE: chunk.retrievedContext.title is generic or wrong
  ↓
Result: "Hairstyle Guide" cited for clothing advice
```

**Root Causes:**
1. **File Upload Metadata Not Specific Enough**
   - Current `display_name` for PDFs is too generic
   - No category metadata tags (e.g., `category: "hairstyle"`)
   - No domain-specific identifiers

2. **Prompt Not Requesting Category-Specific Retrieval**
   - The prompt asks for "style recommendations" broadly
   - Doesn't explicitly request: "Search ONLY clothing guides for outfit advice"
   - File Search retrieves from all documents equally

3. **Citation Extraction Logic Too Generic**
   - `extractCitations()` in `geminiClient.js` uses:
     ```javascript
     source: retrievedContext.title || web.title || 'Style Guide'
     ```
   - Falls back to generic "Style Guide" when title is missing
   - Doesn't validate if the source matches the recommendation category

4. **No Post-Processing Validation**
   - The system doesn't verify: "Is this hairstyle citation for a hairstyle recommendation?"
   - No filtering of irrelevant citations before sending to frontend

### Problem 2: UI/UX Design Issues

**Current State:**
- Flat list of recommendations
- No category separation (hairstyle, clothing, accessories)
- Generic "Suggestion 1, Suggestion 2" labels
- Citations shown as small inline text
- No expandable/collapsible sections
- Limited user interaction
- No visual hierarchy

**User Pain Points:**
- Hard to scan recommendations quickly
- Can't tell which category each suggestion belongs to
- Citations feel like an afterthought
- No sense of priority or importance
- Mobile experience is cramped

---

## Solution Architecture

### Part 1: Fix Citation Logic (Backend)

#### Step 1.1: Enhanced File Upload with Metadata Tags

**File:** `scripts/upload-style-guides.js`

**Current:**
```javascript
const STYLE_GUIDES = [
  {
    filename: 'Hairstyle Guide.pdf',
    displayName: 'Hairstyle Guide - Face Shape Recommendations',
    description: 'Comprehensive hairstyle recommendations'
  },
  // ...
];
```

**Fixed:**
```javascript
const STYLE_GUIDES = [
  {
    filename: 'Hairstyle Guide.pdf',
    displayName: 'Hairstyle Guide - Face Shape Recommendations',
    description: 'Comprehensive hairstyle recommendations',
    category: 'hairstyle',  // ← NEW
    domain: 'hair',         // ← NEW
    tags: ['hairstyle', 'hair', 'cuts', 'styling', 'face-shape']  // ← NEW
  },
  {
    filename: 'Clothing Style Guide.pdf',
    displayName: 'Clothing Style Guide - Body Types & Fashion',
    description: 'Clothing recommendations for different body types',
    category: 'clothing',  // ← NEW
    domain: 'fashion',     // ← NEW
    tags: ['clothing', 'outfit', 'fashion', 'shirts', 'pants', 'tops']  // ← NEW
  },
  {
    filename: 'Accessory Matching Guide.pdf',
    displayName: 'Accessory Matching Guide - Complete Coordination',
    description: 'Accessory coordination principles',
    category: 'accessories',  // ← NEW
    domain: 'fashion',        // ← NEW
    tags: ['accessories', 'jewelry', 'watches', 'bags', 'shoes']  // ← NEW
  },
  {
    filename: 'Color Theory Guide.pdf',
    displayName: 'Color Theory Guide - Skin Tone Matching',
    description: 'Color coordination principles',
    category: 'color',     // ← NEW
    domain: 'general',     // ← NEW
    tags: ['color', 'palette', 'skin-tone', 'matching']  // ← NEW
  }
];
```

**Upload with Custom Metadata:**
```javascript
const uploadResult = await uploadToFileSearchStore(
  filePath,
  storeName,
  {
    displayName: guide.displayName,
    customMetadata: [  // ← NEW: Pass category as metadata
      { key: "category", stringValue: guide.category },
      { key: "domain", stringValue: guide.domain },
      { key: "filename", stringValue: guide.filename }
    ],
    chunkingConfig: {
      maxTokensPerChunk: 200,
      maxOverlapTokens: 20
    }
  }
);
```

#### Step 1.2: Category-Specific File Search Queries

**File:** `shared/prompts/styleRecommendationPrompt.js`

**Current Problem:**
```javascript
// Request type: 'outfit'
taskPrompt = `Search style guides to analyze the user's outfit...`
```
This searches ALL guides without filtering.

**Solution:**
Add metadata filtering to only search relevant guides:

```javascript
switch (requestType) {
  case 'hairstyle':
    taskPrompt = `
IMPORTANT: Search ONLY the Hairstyle Guide and Color Theory Guide for recommendations.

METADATA FILTER: category=hairstyle OR category=color

REQUIRED SEARCHES:
1. What hairstyles does the Hairstyle Guide recommend for ${faceShape} face shape?
2. What hair colors does the Color Guide suggest for ${skinTone}?
3. What styling techniques are documented in the hairstyle guides?

CITATION REQUIREMENT: 
- Every hairstyle recommendation MUST cite "Hairstyle Guide"
- Every color recommendation MUST cite "Color Theory Guide"
- DO NOT cite clothing or accessory guides for hairstyle advice
`;
    break;
    
  case 'outfit':
    taskPrompt = `
IMPORTANT: Search ONLY the Clothing Style Guide and Color Theory Guide for recommendations.

METADATA FILTER: category=clothing OR category=color

REQUIRED SEARCHES:
1. Search Clothing Guide for outfit recommendations for ${bodyType}
2. Search Color Guide for palette matching ${skinTone}
3. Find style coordination rules from Clothing Guide

CITATION REQUIREMENT:
- Every clothing recommendation MUST cite "Clothing Style Guide"
- Every color recommendation MUST cite "Color Theory Guide"  
- DO NOT cite hairstyle guides for outfit advice
`;
    break;
    
  case 'overall':
  default:
    taskPrompt = `
IMPORTANT: Search ALL style guides but keep recommendations domain-specific.

METADATA FILTERS:
- For hairstyle suggestions: category=hairstyle
- For clothing suggestions: category=clothing
- For accessory suggestions: category=accessories
- For color advice: category=color

CITATION REQUIREMENT:
- Hairstyle recommendations → cite "Hairstyle Guide"
- Clothing recommendations → cite "Clothing Style Guide"
- Accessory recommendations → cite "Accessory Matching Guide"
- Color recommendations → cite "Color Theory Guide"
- NEVER mix categories in citations
`;
    break;
}
```

#### Step 1.3: Enhanced Citation Extraction with Category Validation

**File:** `shared/gemini/geminiClient.js`

**Current extractCitations():**
```javascript
export function extractCitations(groundingMetadata) {
  if (!groundingMetadata) return [];
  
  const citations = [];
  
  if (groundingMetadata.groundingChunks) {
    groundingMetadata.groundingChunks.forEach((chunk, index) => {
      const retrievedContext = chunk.retrievedContext || {};
      
      citations.push({
        index: citations.length + 1,
        source: retrievedContext.title || 'Style Guide',  // ← TOO GENERIC
        excerpt: retrievedContext.text?.substring(0, 500) || '',
        relevanceScore: 1.0,
        uri: retrievedContext.uri || null
      });
    });
  }
  
  return citations;
}
```

**Enhanced Version with Category Detection:**
```javascript
/**
 * Extract category from document title or content
 * @param {string} title - Document title
 * @param {string} excerpt - Text excerpt
 * @returns {string} Category: hairstyle, clothing, accessories, color, or general
 */
function detectCategory(title, excerpt) {
  const combined = `${title} ${excerpt}`.toLowerCase();
  
  // Priority order: most specific first
  if (/hairstyle|hair.?cut|hair.?style|bangs|layers|hair.?color/i.test(combined)) {
    return 'hairstyle';
  }
  if (/clothing|outfit|shirt|pant|dress|jacket|blazer|fashion|garment/i.test(combined)) {
    return 'clothing';
  }
  if (/accessor|jewelry|watch|bag|shoe|belt|scarf|hat/i.test(combined)) {
    return 'accessories';
  }
  if (/color.?theory|color.?palette|skin.?tone|undertone|hue|shade/i.test(combined)) {
    return 'color';
  }
  
  return 'general';
}

/**
 * Map source title to clean, user-friendly name
 * @param {string} rawTitle - Raw title from grounding metadata
 * @param {string} category - Detected category
 * @returns {string} Clean source name
 */
function mapSourceTitle(rawTitle, category) {
  const title = rawTitle.toLowerCase();
  
  // Exact matches
  if (title.includes('hairstyle guide')) return 'Hairstyle Guide';
  if (title.includes('clothing style guide')) return 'Clothing Style Guide';
  if (title.includes('accessory matching guide')) return 'Accessory Matching Guide';
  if (title.includes('color theory guide')) return 'Color Theory Guide';
  
  // Fallback based on category
  const categoryMap = {
    'hairstyle': 'Hairstyle Guide',
    'clothing': 'Clothing Style Guide',
    'accessories': 'Accessory Matching Guide',
    'color': 'Color Theory Guide',
    'general': 'Style Guide'
  };
  
  return categoryMap[category] || 'Style Guide';
}

/**
 * Extract and format citations with category validation
 * @param {Object|null} groundingMetadata - Raw grounding metadata from Gemini
 * @returns {Array<Object>} Array of formatted citation objects with categories
 */
export function extractCitations(groundingMetadata) {
  if (!groundingMetadata) {
    return [];
  }
  
  const citations = [];
  
  // Check for groundingChunks (current structure)
  if (groundingMetadata.groundingChunks && Array.isArray(groundingMetadata.groundingChunks)) {
    groundingMetadata.groundingChunks.forEach((chunk, index) => {
      const retrievedContext = chunk.retrievedContext || {};
      const rawTitle = retrievedContext.title || '';
      const excerpt = retrievedContext.text || '';
      
      // Detect category from content
      const category = detectCategory(rawTitle, excerpt);
      
      // Map to clean source name
      const source = mapSourceTitle(rawTitle, category);
      
      citations.push({
        index: citations.length + 1,
        source: source,
        category: category,  // ← NEW: Add category
        excerpt: excerpt.substring(0, 500),
        relevanceScore: 1.0,
        uri: retrievedContext.uri || null,
        chunkId: null,
        rawTitle: rawTitle  // ← NEW: Keep raw title for debugging
      });
    });
  }
  
  console.log(`[GEMINI-CLIENT] Extracted ${citations.length} citations with categories:`, 
    citations.map(c => ({ source: c.source, category: c.category })));
  
  return citations;
}
```

#### Step 1.4: Post-Processing: Match Citations to Recommendations

**File:** `api/style-recommendations.js`

**Add validation before returning to frontend:**

```javascript
// After getting recommendations and citations from AI
const recommendations = result.json;
const citations = extractCitations(result.grounding.metadata);

// NEW: Validate and match citations to recommendation categories
const validatedRecommendations = recommendations.improvements.map((rec, index) => {
  const recCategory = rec.category; // e.g., 'hair', 'clothing', 'accessories'
  
  // Find citations matching this recommendation's category
  const matchingCitations = citations.filter(citation => {
    // Map recommendation categories to citation categories
    if (recCategory === 'hair' && citation.category === 'hairstyle') return true;
    if (recCategory === 'clothing' && citation.category === 'clothing') return true;
    if (recCategory === 'accessories' && citation.category === 'accessories') return true;
    if (citation.category === 'color') return true; // Color applies to all
    return false;
  });
  
  // If no matching citations, find the closest one or use generic
  const assignedCitation = matchingCitations.length > 0 
    ? matchingCitations[0]
    : { source: 'Style Analysis', category: 'general', excerpt: '' };
  
  return {
    ...rec,
    citation: assignedCitation,  // ← Attach specific citation
    citationValidated: matchingCitations.length > 0
  };
});

// Return with validated citations
return res.status(200).json({
  success: true,
  requestType: requestType,
  recommendations: {
    ...recommendations,
    improvements: validatedRecommendations  // ← Use validated version
  },
  citations: citations,
  sources: citations.map(c => ({
    guide: c.source,
    category: c.category,  // ← NEW
    excerpt: c.excerpt.substring(0, 200),
    relevance: c.relevanceScore || 0
  })),
  metadata: {
    model: result.model,
    queryTime: duration,
    citationCount: citations.length,
    isGrounded: citations.length > 0,
    hasUserContext: !!latestReport
  }
});
```

---

### Part 2: UI/UX Redesign (Frontend)

#### Design Philosophy

**Inspiration:** Apple, Google Material You, Stripe  
**Principles:**
- **Clarity**: Information hierarchy that guides the eye
- **Delight**: Subtle animations that feel premium
- **Efficiency**: Quick scanning with expandable details
- **Trustworthy**: Clear source attribution

#### Component Architecture

```
StyleCheckResultsPage
├── ResultHeader (verdict, confidence, image)
├── CategoryCardsGrid
│   ├── HairstyleCard (expandable)
│   ├── ClothingCard (expandable)
│   ├── AccessoriesCard (expandable)
│   └── ColorPaletteCard (expandable)
├── QuickWinsSection
└── ActionButtons
```

#### Design Specifications

**Typography:**
- Headings: Inter/SF Pro Display, 600 weight
- Body: Inter/SF Pro Text, 400 weight
- Citations: Mono font (JetBrains Mono), 12px

**Colors:**
- Success: #10B981 (green-500)
- Warning: #F59E0B (amber-500)
- Neutral: #64748B (slate-500)
- Background: rgba(255, 255, 255, 0.6) backdrop-blur

**Spacing:**
- Card padding: 24px
- Grid gap: 16px
- Section margins: 32px

**Animations (Framer Motion):**
- Card hover: scale(1.02), shadow, 200ms ease-out
- Expand: height auto, opacity 1, 300ms ease-in-out
- Stagger: 50ms delay between cards
- Respect prefers-reduced-motion

#### Component Implementation

**File:** Create new `src/components/StyleCheck/CategoryCard.tsx`

```typescript
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, BookOpen, CheckCircle, AlertCircle } from 'lucide-react';
import { useState } from 'react';

interface Citation {
  source: string;
  category: string;
  excerpt: string;
  relevanceScore: number;
}

interface Recommendation {
  current: string;
  suggestion: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  citation: Citation;
  citationValidated: boolean;
}

interface CategoryCardProps {
  category: 'hairstyle' | 'clothing' | 'accessories' | 'color';
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  recommendations: Recommendation[];
  defaultExpanded?: boolean;
}

export function CategoryCard({
  category,
  title,
  icon: Icon,
  recommendations,
  defaultExpanded = false
}: CategoryCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  
  const hasRecommendations = recommendations.length > 0;
  const highPriorityCount = recommendations.filter(r => r.priority === 'high').length;
  
  // Color scheme per category
  const colorSchemes = {
    hairstyle: {
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      text: 'text-purple-700',
      icon: 'text-purple-600',
      badge: 'bg-purple-100 text-purple-700'
    },
    clothing: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-700',
      icon: 'text-blue-600',
      badge: 'bg-blue-100 text-blue-700'
    },
    accessories: {
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      text: 'text-amber-700',
      icon: 'text-amber-600',
      badge: 'bg-amber-100 text-amber-700'
    },
    color: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      text: 'text-green-700',
      icon: 'text-green-600',
      badge: 'bg-green-100 text-green-700'
    }
  };
  
  const colors = colorSchemes[category];
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
      className={`
        glass-card border-2 ${colors.border}
        hover:shadow-soft-lg transition-all cursor-pointer
        ${!hasRecommendations ? 'opacity-60' : ''}
      `}
      onClick={() => setIsExpanded(!isExpanded)}
    >
      {/* Card Header */}
      <div className="p-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Category Icon */}
          <div className={`
            w-12 h-12 rounded-xl ${colors.bg}
            flex items-center justify-center
          `}>
            <Icon className={`w-6 h-6 ${colors.icon}`} />
          </div>
          
          {/* Title & Status */}
          <div>
            <h3 className="text-lg font-semibold text-neutral-800">
              {title}
            </h3>
            {hasRecommendations ? (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm text-neutral-600">
                  {recommendations.length} {recommendations.length === 1 ? 'suggestion' : 'suggestions'}
                </span>
                {highPriorityCount > 0 && (
                  <span className={`text-xs px-2 py-0.5 rounded-full ${colors.badge}`}>
                    {highPriorityCount} priority
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1 mt-1">
                <CheckCircle className="w-4 h-4 text-success-600" />
                <span className="text-sm text-success-600">Looking great!</span>
              </div>
            )}
          </div>
        </div>
        
        {/* Expand Icon */}
        {hasRecommendations && (
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown className="w-5 h-5 text-neutral-400" />
          </motion.div>
        )}
      </div>
      
      {/* Expandable Content */}
      <AnimatePresence>
        {isExpanded && hasRecommendations && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6 space-y-4 border-t border-neutral-100 pt-4">
              {recommendations.map((rec, index) => (
                <RecommendationItem
                  key={index}
                  recommendation={rec}
                  index={index}
                  categoryColors={colors}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function RecommendationItem({ 
  recommendation, 
  index, 
  categoryColors 
}: {
  recommendation: Recommendation;
  index: number;
  categoryColors: any;
}) {
  const [showCitation, setShowCitation] = useState(false);
  
  const priorityColors = {
    high: 'border-l-error-500',
    medium: 'border-l-warning-500',
    low: 'border-l-success-500'
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`
        p-4 bg-white/60 rounded-lg border-l-4 ${priorityColors[recommendation.priority]}
        hover:bg-white/80 transition-colors
      `}
    >
      {/* Current State */}
      <div className="mb-2">
        <span className="text-xs font-medium text-neutral-500 uppercase tracking-wide">
          Current
        </span>
        <p className="text-sm text-neutral-700 mt-1">
          {recommendation.current}
        </p>
      </div>
      
      {/* Suggestion */}
      <div className="mb-2">
        <span className="text-xs font-medium text-neutral-500 uppercase tracking-wide">
          Suggestion
        </span>
        <p className="text-sm font-medium text-neutral-900 mt-1">
          {recommendation.suggestion}
        </p>
      </div>
      
      {/* Reason */}
      <div className="mb-3">
        <span className="text-xs font-medium text-neutral-500 uppercase tracking-wide">
          Why this works
        </span>
        <p className="text-sm text-neutral-600 mt-1">
          {recommendation.reason}
        </p>
      </div>
      
      {/* Citation */}
      <div className="pt-3 border-t border-neutral-200">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowCitation(!showCitation);
          }}
          className="flex items-center gap-2 text-xs text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="font-medium">
            Based on: {recommendation.citation.source}
          </span>
          {!recommendation.citationValidated && (
            <AlertCircle className="w-3 h-3 text-warning-600" title="Citation may be approximate" />
          )}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showCitation ? 'rotate-180' : ''}`} />
        </button>
        
        <AnimatePresence>
          {showCitation && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-2 p-3 bg-neutral-50 rounded text-xs text-neutral-600 font-mono overflow-hidden"
            >
              {recommendation.citation.excerpt.substring(0, 200)}...
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
```

**File:** Update `src/pages/StyleCheckPage.tsx` - Replace ResultsView component

```typescript
const ResultsView = ({ result, imagePreview, onReset, confidenceScore }: ResultsViewProps) => {
  // Group recommendations by category
  const categorizedRecs = {
    hairstyle: result.recommendations.filter((r: any) => r.category === 'hair'),
    clothing: result.recommendations.filter((r: any) => r.category === 'clothing'),
    accessories: result.recommendations.filter((r: any) => r.category === 'accessories'),
    color: result.recommendations.filter((r: any) => r.category === 'color' || r.category === 'general')
  };
  
  return (
    <div className="space-y-8">
      {/* Overall Verdict Header */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="glass-card p-8 text-center"
      >
        {/* Verdict icon, score, etc. - keep existing */}
      </motion.div>
      
      {/* Category Cards Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        <CategoryCard
          category="hairstyle"
          title="Hairstyle"
          icon={Sparkles}
          recommendations={categorizedRecs.hairstyle}
          defaultExpanded={categorizedRecs.hairstyle.length > 0}
        />
        
        <CategoryCard
          category="clothing"
          title="Outfit & Clothing"
          icon={Shirt}
          recommendations={categorizedRecs.clothing}
          defaultExpanded={categorizedRecs.clothing.length > 0}
        />
        
        <CategoryCard
          category="accessories"
          title="Accessories"
          icon={Watch}
          recommendations={categorizedRecs.accessories}
          defaultExpanded={categorizedRecs.accessories.length > 0}
        />
        
        <CategoryCard
          category="color"
          title="Color Coordination"
          icon={Palette}
          recommendations={categorizedRecs.color}
          defaultExpanded={categorizedRecs.color.length > 0}
        />
      </div>
      
      {/* Quick Wins Section (if applicable) */}
      {result.quick_wins && result.quick_wins.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-neutral-800 mb-4 flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-warning-600" />
            Quick Wins
          </h3>
          <div className="grid md:grid-cols-2 gap-3">
            {result.quick_wins.map((win: string, index: number) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.05 }}
                className="flex items-start gap-2 p-3 bg-success-50 rounded-lg"
              >
                <Check className="w-4 h-4 text-success-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-neutral-700">{win}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
      
      {/* Action Buttons - keep existing */}
    </div>
  );
};
```

#### Framer Motion Best Practices

**Animation Timings:**
```typescript
const animations = {
  // Card entrance
  cardEnter: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] }
  },
  
  // Hover effect
  cardHover: {
    scale: 1.02,
    transition: { duration: 0.2, ease: 'easeOut' }
  },
  
  // Expand/collapse
  expand: {
    initial: { height: 0, opacity: 0 },
    animate: { height: 'auto', opacity: 1 },
    exit: { height: 0, opacity: 0 },
    transition: { duration: 0.3, ease: 'easeInOut' }
  },
  
  // Stagger children
  stagger: {
    staggerChildren: 0.05,
    delayChildren: 0.1
  }
};

// Accessibility: Respect reduced motion
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const motionProps = prefersReducedMotion
  ? { initial: false, animate: false }
  : animations.cardEnter;
```

---

## Implementation Plan

### Phase 1: Backend Citation Fixes (Priority: CRITICAL)

**Duration:** 2-3 hours

1. **Re-upload Style Guides with Metadata** (30 min)
   - Update `scripts/upload-style-guides.js` with category tags
   - Run script to re-upload all PDFs with metadata
   - Verify in logs that metadata is attached

2. **Enhance Prompts with Category Filtering** (45 min)
   - Update `shared/prompts/styleRecommendationPrompt.js`
   - Add explicit category filters to each request type
   - Test that prompts request category-specific searches

3. **Improve Citation Extraction** (60 min)
   - Update `extractCitations()` in `shared/gemini/geminiClient.js`
   - Add `detectCategory()` and `mapSourceTitle()` functions
   - Add logging to verify category detection

4. **Add Citation Validation** (45 min)
   - Update `api/style-recommendations.js`
   - Add post-processing to match citations to recommendations
   - Add `citationValidated` flag to response

**Testing:**
```bash
# Backend manual test
curl -X POST http://localhost:3001/api/style-recommendations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "imageData": "...",
    "mimeType": "image/jpeg",
    "requestType": "outfit"
  }'

# Check response for:
# - citations[].category matches recommendations[].category
# - citations[].source is specific (not generic "Style Guide")
# - No hairstyle citations for clothing recommendations
```

### Phase 2: Frontend UI Redesign (Priority: HIGH)

**Duration:** 4-5 hours

1. **Create CategoryCard Component** (2 hours)
   - Create `src/components/StyleCheck/CategoryCard.tsx`
   - Implement expandable card with Framer Motion
   - Add hover effects, animations
   - Test on mobile and desktop

2. **Update StyleCheckPage** (1.5 hours)
   - Update ResultsView to use CategoryCard
   - Group recommendations by category
   - Add category icons (Scissors, Shirt, Watch, Palette)
   - Test flow end-to-end

3. **Polish and Accessibility** (1 hour)
   - Add `prefers-reduced-motion` support
   - Ensure keyboard navigation works
   - Test contrast ratios (WCAG AA)
   - Add loading skeletons

4. **Mobile Optimization** (30 min)
   - Test on mobile viewport
   - Adjust card spacing for mobile
   - Ensure touch targets are 44px minimum

**Testing:**
```bash
# Frontend dev server
npm run dev

# Test flow:
1. Upload outfit photo
2. Verify categories appear
3. Expand/collapse each card
4. Check citations match categories
5. Test on mobile
6. Test with reduced motion enabled
```

### Phase 3: End-to-End Validation (Priority: HIGH)

**Duration:** 1 hour

1. **Test Complete Flow**
   - Upload hairstyle-focused photo → verify only hairstyle citations
   - Upload outfit photo → verify only clothing/color citations
   - Upload full-body photo → verify mixed categories are correct

2. **Verify Citation Accuracy**
   - Check each recommendation's citation
   - Ensure no "Hairstyle Guide" for clothing
   - Ensure no "Clothing Guide" for hairstyle

3. **Performance Check**
   - Verify animations are smooth (60fps)
   - Check API response times (<5s)
   - Ensure no memory leaks

---

## Deployment Checklist

### Backend
- [ ] Environment variable `STYLE_GUIDES_STORE_NAME` is set
- [ ] Style guides re-uploaded with category metadata
- [ ] Backend logs show category detection working
- [ ] Citations include `category` field

### Frontend
- [ ] CategoryCard component is responsive
- [ ] Framer Motion animations work smoothly
- [ ] Reduced motion is respected
- [ ] Mobile experience is polished
- [ ] Citations display correctly

### Monitoring
- [ ] Track citation accuracy metrics
- [ ] Monitor API response times
- [ ] Check for user feedback on new UI
- [ ] Verify mobile usage patterns

---

## Success Metrics

### Citation Accuracy
- **Target:** 95%+ of citations match recommendation category
- **Measure:** `citationValidated: true` rate in API responses

### User Experience
- **Target:** <3s time to see results
- **Target:** 60fps animation performance
- **Target:** <2 clicks to see full recommendation

### User Feedback
- **Track:** User satisfaction scores
- **Track:** Citation trust indicators ("Was this citation helpful?")

---

## Rollback Plan

If issues arise:

1. **Backend Rollback:**
   ```bash
   git revert <commit-hash>  # Revert citation logic changes
   npm run dev  # Restart backend
   ```

2. **Frontend Rollback:**
   ```bash
   git checkout main -- src/pages/StyleCheckPage.tsx
   git checkout main -- src/components/StyleCheck/
   ```

3. **File Search Rollback:**
   - Keep old store name in environment
   - PDFs remain unchanged (safe to keep metadata)

---

## Long-Term Improvements

### Phase 4: Advanced Features (Future)

1. **AI-Powered Citation Ranking**
   - Use relevance scores to rank citations
   - Show most confident citation first

2. **Interactive Citation Explorer**
   - Click citation to see full style guide section
   - Inline PDF viewer for reference

3. **User Feedback Loop**
   - "Was this citation helpful?" buttons
   - Use feedback to improve retrieval

4. **Multi-Image Analysis**
   - Upload before/after photos
   - Compare style evolution

---

## Conclusion

This comprehensive solution addresses both the **citation mismatch problem** (via metadata, category filtering, and validation) and the **UI/UX enhancement** (via category cards, Framer Motion, and mobile-first design).

**Key Innovation:**
- File-level category metadata prevents cross-domain citation pollution
- Post-processing validation ensures accuracy
- Category-based UI makes recommendations scannable and actionable

**Estimated Total Time:** 7-9 hours  
**Risk Level:** Low (incremental changes, easy rollback)  
**User Impact:** High (trust, clarity, delight)

---

**Next Steps:**
1. Review and approve this plan
2. Implement Phase 1 (backend fixes)
3. Test citation accuracy
4. Implement Phase 2 (UI redesign)
5. Deploy and monitor

**Questions or concerns? Let's discuss before proceeding.**

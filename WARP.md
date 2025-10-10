# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

Project overview
- Frontend: React 18 + TypeScript + Vite 5 + Tailwind CSS
- Purpose: Premium UI for AI-powered facial aesthetic analysis (FACE│SCIENT v2)
- Key paths: src/main.tsx (bootstrap), src/App.tsx (app orchestration), src/components/* (UI), src/services/geminiService.ts (AI integration)
- Config: vite.config.ts, tsconfig*.json, tailwind.config.js, eslint.config.js

Environment
- Use Node.js 18+ (required by Vite 5.x). If your local setup differs from README, prefer Node 18+ to avoid dev/build issues.

Core commands
- Install dependencies: npm install
- Start dev server: npm run dev  (Vite, defaults to http://localhost:5173)
- Build for production: npm run build
- Preview production build: npm run preview
- Lint (ESLint): npm run lint
- Type check (tsc project refs): npm run typecheck
- Tests: No test runner is configured in this repo at present.

Big-picture architecture
- Application shell
  - src/main.tsx mounts <App/> and imports global styles (index.css). This is a client-side SPA setup via Vite + React.
  - Vite config (vite.config.ts) enables @vitejs/plugin-react and excludes lucide-react from optimizeDeps.

- State orchestration (src/App.tsx)
  - High-level states: 'upload' → 'analyzing' → 'results'.
  - User selects an image in ImageUpload; App stores File, clears errors.
  - On Analyze: App calls checkImageQuality(file) first; if invalid, shows a styled error and returns to 'upload'.
  - If valid, App calls analyzeImage(file); on success, transitions to 'results' and renders ResultsView with the structured AnalysisResult; errors bubble back to an error banner and reset to 'upload'.

- Components (src/components)
  - ImageUpload.tsx: Handles drag/drop and file input; previews the image; emits onImageReady(File) and provides an Analyze action. Includes user guidance and robust UI states (drag-active, analyzing disabled, preview). Basic client-side file type validation.
  - ResultsView.tsx: Renders the returned AI analysis (ABS, percentile, short/long-term scores, sexualAppeal, weakLink, topActions, per-feature breakdown with bars, tweaks, citations, and uncertainty). Uses small helpers to map numeric scores to colors/backgrounds for visual hierarchy.

- AI integration (src/services/geminiService.ts)
  - Provides analyzeImage(File) → Promise<AnalysisResult> and checkImageQuality(File) → Promise<{ valid: boolean; reason?: string }>.
  - Converts the image to Base64 (fileToBase64) and posts to Google Generative Language (Gemini) endpoint with inline_data (image) plus a rich SYSTEM_PROMPT that enforces a strict JSON output schema (AnalysisResult). Generation config uses a modest temperature; the service extracts the first candidate text, regexes the JSON object, and parses it.
  - Types (FeatureAnalysis, TopAction, AnalysisResult) are defined locally and consumed by App and ResultsView for type safety and predictable rendering.
  - Error handling: network non-OK throws; malformed responses (no JSON object) throw; callers (App) surface errors via UI and state resets.

- Styling & design system
  - Tailwind: tailwind.config.js defines an extended theme (primary indigo, accent pink, warm neutral scale, semantic colors, custom shadows, Inter as default font). Content scanning includes index.html and src/**/*.{js,ts,jsx,tsx}.
  - Components leverage the design tokens for consistent, premium visual language; transitions and elevation (soft shadows) convey depth.

- Linting and TypeScript
  - ESLint (eslint.config.js) uses @eslint/js + typescript-eslint recommended configs, with react-hooks and react-refresh plugins. Lint command is npm run lint.
  - TypeScript config (tsconfig.app.json) uses strict mode, bundler moduleResolution, JSX react-jsx, and includes src/. Project references are coordinated via tsconfig.json.

Operational notes
- The README.md documents design principles and getting started; this file focuses on high-signal commands and cross-file architecture so agents can quickly navigate and modify relevant parts.
- AI configuration and prompt live in src/services/geminiService.ts. If you need to adjust output shape or generation parameters, do it there and propagate type updates to AnalysisResult consumers (ResultsView, App).

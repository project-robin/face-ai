# Auth Token Fix Script

## Files Fixed (4/9):
✅ TimelineSimulator.tsx  
✅ HabitSlider.tsx  
✅ ProductMarketplace.tsx  
✅ ProductCard.tsx  

## Files Remaining (5/9):

### 5. ProductReviews.tsx
Line 29: `const token = await (window as any).auth?.currentUser?.getIdToken?.();`
- Add import: `import { useAuth } from '../../../contexts/AuthContext';`
- Add hook: `const { session } = useAuth();`
- Replace: `const token = session?.access_token;`

### 6. CommunityHub.tsx
Line 63: `const token = await (window as any).auth?.currentUser?.getIdToken?.();`
Line 95: `const token = await (window as any).auth?.currentUser?.getIdToken?.();`
- Add import: `import { useAuth } from '../../../contexts/AuthContext';`
- Add hook: `const { session } = useAuth();`
- Replace both: `const token = session?.access_token;`

### 7. GroupDetail.tsx
Line 81: `const token = await (window as any).auth?.currentUser?.getIdToken?.();`
- Add import: `import { useAuth } from '../../../contexts/AuthContext';`
- Add hook: `const { session } = useAuth();`
- Replace: `const token = session?.access_token;`

### 8. AgingForecaster.tsx
Line 39: `const token = await (window as any).auth?.currentUser?.getIdToken?.();`
Line 61: `const token = await (window as any).auth?.currentUser?.getIdToken?.();`
- Add import: `import { useAuth } from '../../../contexts/AuthContext';`
- Add hook: `const { session } = useAuth();`
- Replace both: `const token = session?.access_token;`

### 9. HabitTracker.tsx
Line 43: `const token = await (window as any).auth?.currentUser?.getIdToken?.();`
Line 64: `const token = await (window as any).auth?.currentUser?.getIdToken?.();`
Line 97: `const token = await (window as any).auth?.currentUser?.getIdToken?.();`
- Add import: `import { useAuth } from '../../../contexts/AuthContext';`
- Add hook: `const { session } = useAuth();`
- Replace all 3: `const token = session?.access_token;`

## Quick Apply Pattern:
For each file:
1. Add import after other imports
2. Add `const { session } = useAuth();` after function declaration
3. Replace all `const token = await (window as any).auth?.currentUser?.getIdToken?.();` with `const token = session?.access_token;`

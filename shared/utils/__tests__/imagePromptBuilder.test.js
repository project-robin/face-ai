import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildTransformationPrompt } from '../imagePromptBuilder.js';

const sampleAnalysis = {
  features: [
    { name: 'Skin Quality', score: 72, leverage: 'Boost glow with niacinamide and hydrate daily' },
    { name: 'Jawline & Lower Third', score: 58, leverage: 'Keep jawline workouts consistent' },
    { name: 'Eye Area', score: 68, leverage: "Brighten under-eye region with color corrector" },
  ],
  topActions: [
    { action: 'Adopt nightly retinol routine for clearer skin', impact: 0.8 },
    { action: 'Style hair with extra crown volume to elongate face', impact: 0.6 },
    { action: 'Refine eyebrow shape weekly to frame eyes better', impact: 0.4 },
  ],
  shortTermTweaks: [
    'Use concealer to neutralize dark circles',
  ],
  longTermTweaks: [
    'Improve posture for more defined jaw appearance',
  ],
};

test('buildTransformationPrompt includes recommendation-driven edits', () => {
  const promptResult = buildTransformationPrompt(sampleAnalysis);

  assert.ok(promptResult.prompt.includes('CRITICAL EDITS:'), 'critical edits section missing');
  assert.ok(promptResult.prompt.includes('SUPPORTING TOUCHES:'), 'supporting edits section missing');

  assert.ok(
    promptResult.prompt.includes('polish hairstyle with added volume'),
    'hair styling recommendation not represented'
  );

  assert.ok(
    promptResult.prompt.includes('brighten and smooth the eye area'),
    'eye area recommendation not represented'
  );

  assert.ok(
    promptResult.appliedFeatures.includes('Hair Styling'),
    'hair styling feature not tracked'
  );

  assert.ok(
    promptResult.improvementsCount >= 4,
    'improvements count should include combined edits'
  );
});

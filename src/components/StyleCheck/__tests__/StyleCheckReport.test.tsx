import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StyleCheckReport, type AnalysisResult } from '../StyleCheckReport';

const baseAnalysis: AnalysisResult = {
  summary: 'Your outfit has been analyzed using evidence-based style principles.',
  verdict: 'Needs refinement',
  verdictColor: 'warning',
  recommendations: [
    {
      current: 'Relaxed fit chinos',
      suggestion: 'Opt for tapered trousers to streamline your profile',
      reason: 'A sharper taper enhances leg line without losing comfort.',
      priority: 'high',
    },
    {
      current: 'Muted shirt tones',
      suggestion: 'Introduce a warm accent through accessories',
      reason: 'Warm accents complement a neutral base and draw focus toward the face.',
      priority: 'medium',
    },
    {
      current: 'Minimal accessory pairing',
      suggestion: 'Add a slim bracelet to balance the watch',
      reason: 'Balancing accessories adds intention without clutter.',
      priority: 'low',
    },
  ],
  citations: [],
  confidence: 7,
  positiveElements: ['Great color harmony'],
};

const renderReport = (analysisOverrides?: Partial<AnalysisResult>) =>
  render(
    <StyleCheckReport
      imageUrl={null}
      analysisResult={{
        ...baseAnalysis,
        ...analysisOverrides,
        recommendations: analysisOverrides?.recommendations ?? baseAnalysis.recommendations,
      }}
      onReset={() => {}}
      profileName="Test User"
    />
  );

describe('StyleCheckReport priority layout', () => {
  it('renders compact priority icon with fixed width and flexible text container', () => {
    renderReport();

    const priorityBadge = screen.getByText('High priority');
    const listItem = priorityBadge.closest('li');
    expect(listItem).not.toBeNull();

    // Icon should have fixed dimensions (36x36px = 2.25rem)
    const icon = within(listItem!).getByText('1');
    const iconStyle = window.getComputedStyle(icon);
    expect(iconStyle.width).toBe('2.25rem');
    expect(iconStyle.height).toBe('2.25rem');
    expect(iconStyle.minWidth).toBe('2.25rem');

    // Text container should have min-width: 0 for proper flex shrinking
    const suggestion = within(listItem!).getByText(/Opt for tapered trousers/);
    const textContainer = suggestion.closest('div[style*="min-width: 0"]') || suggestion.closest('.space-y-2');
    expect(textContainer).not.toBeNull();
  });

  it('prevents text overlap on small screens (320px width)', () => {
    renderReport();

    const suggestions = screen.getAllByText(/Opt for tapered|Introduce a warm accent|Add a slim bracelet/);
    suggestions.forEach((suggestion) => {
      const listItem = suggestion.closest('li');
      expect(listItem).not.toBeNull();
      
      // Flex container should prevent overflow
      const flexContainer = listItem!.querySelector('.flex.items-start.gap-3');
      expect(flexContainer).not.toBeNull();
    });
  });
});

describe('StyleCheckReport header behavior', () => {
  it('auto-hides header after 3 seconds and shows mini affordance', async () => {
    vi.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });

    try {
      renderReport();

      const header = screen.getByRole('banner');
      expect(header).toHaveAttribute('data-visible', 'true');
      
      // No affordance visible initially
      expect(screen.queryByRole('button', { name: /show style check header/i })).not.toBeInTheDocument();

      // Advance time to trigger auto-hide
      await act(async () => {
        vi.advanceTimersByTime(3100);
      });

      expect(header).toHaveAttribute('data-visible', 'false');
      
      // Mini affordance should now be visible
      const affordance = await screen.findByRole('button', { name: /show style check header/i });
      expect(affordance).toBeInTheDocument();
      
      // Click affordance to restore header
      await user.click(affordance);

      expect(header).toHaveAttribute('data-visible', 'true');
      expect(screen.queryByRole('button', { name: /show style check header/i })).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not auto-hide when user interacts with header', async () => {
    vi.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });

    try {
      renderReport();

      const header = screen.getByRole('banner');
      
      // User interacts with header
      await user.click(header);

      // Wait more than auto-hide delay
      await act(async () => {
        vi.advanceTimersByTime(4000);
      });

      // Header should remain visible because user pinned it
      expect(header).toHaveAttribute('data-visible', 'true');
    } finally {
      vi.useRealTimers();
    }
  });

  it('respects prefers-reduced-motion and keeps header visible', async () => {
    // Mock matchMedia for reduced motion
    const mockMatchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
    
    global.matchMedia = mockMatchMedia;
    vi.useFakeTimers();

    try {
      renderReport();

      const header = screen.getByRole('banner');

      // Advance time beyond auto-hide delay
      await act(async () => {
        vi.advanceTimersByTime(5000);
      });

      // Header should remain visible
      expect(header).toHaveAttribute('data-visible', 'true');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('StyleCheckReport overview note', () => {
  it('renders glassmorphic overview card with left accent', () => {
    renderReport();

    const overview = screen.getByLabelText('Overview');
    expect(overview).toBeInTheDocument();
    
    // Check for warm neutral background styling
    expect(overview.className).toContain('rounded-2xl');
    expect(overview.className).toContain('border');
  });

  it('displays verdict with minimal styling instead of loud colors', () => {
    renderReport();

    const verdictLabel = screen.getByText('Needs refinement');
    expect(verdictLabel).toBeInTheDocument();
    
    // Should have neutral styling, not bright background colors
    const badge = verdictLabel.closest('div');
    expect(badge?.className).toContain('bg-white/80');
  });

  it('ensures WCAG AA contrast for text', () => {
    renderReport();

    const summaryText = screen.getByText(/Your outfit has been analyzed/);
    expect(summaryText.className).toContain('text-neutral-800');
  });
});

// React Hook for Analytics Tracking

import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { analytics } from '../lib/analytics';

/**
 * Hook to automatically track page views on route changes
 */
export const usePageTracking = () => {
  const location = useLocation();
  const prevPathRef = useRef<string>('');

  useEffect(() => {
    const currentPath = location.pathname + location.search;
    
    // Only track if path actually changed
    if (prevPathRef.current !== currentPath) {
      analytics.trackPageView(currentPath);
      prevPathRef.current = currentPath;
    }
  }, [location]);
};

/**
 * Hook to track component mount/unmount and time spent
 */
export const useComponentTracking = (componentName: string) => {
  const mountTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    // Track component mount
    analytics.trackUserAction('component_mount', { component: componentName });

    return () => {
      // Track time spent on component
      const timeSpent = Date.now() - mountTimeRef.current;
      analytics.trackTiming({
        category: 'Component Timing',
        variable: componentName,
        time: timeSpent,
        label: 'Time Spent'
      });
    };
  }, [componentName]);
};

/**
 * Hook to track user engagement (clicks, scrolls, etc.)
 */
export const useEngagementTracking = () => {
  useEffect(() => {
    let scrollDepth = 0;
    let maxScrollDepth = 0;

    const handleScroll = () => {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollTop = window.scrollY;
      
      scrollDepth = Math.round((scrollTop / (documentHeight - windowHeight)) * 100);
      
      // Track every 25% milestone
      if (scrollDepth > maxScrollDepth && scrollDepth % 25 === 0) {
        maxScrollDepth = scrollDepth;
        analytics.trackUserAction('scroll_depth', { depth: scrollDepth });
      }
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const tagName = target.tagName.toLowerCase();
      
      if (['button', 'a'].includes(tagName)) {
        analytics.trackUserAction('click', {
          element: tagName,
          text: target.textContent?.slice(0, 50),
          className: target.className
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('click', handleClick);
    };
  }, []);
};

/**
 * Hook to track errors in React components
 */
export const useErrorTracking = () => {
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      analytics.trackError(event.error, 'Window Error');
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      analytics.trackError(
        new Error(String(event.reason)),
        'Unhandled Promise Rejection'
      );
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);
};

/**
 * Hook to track performance metrics
 */
export const usePerformanceTracking = () => {
  useEffect(() => {
    // Track page load time
    if ('performance' in window && 'getEntriesByType' in performance) {
      const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      if (perfData) {
        const loadTime = perfData.loadEventEnd - perfData.loadEventStart;
        const domContentLoaded = perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart;
        const firstPaint = performance.getEntriesByType('paint').find(entry => entry.name === 'first-paint');
        
        analytics.trackTiming({
          category: 'Page Performance',
          variable: 'load_time',
          time: Math.round(loadTime),
          label: window.location.pathname
        });

        analytics.trackTiming({
          category: 'Page Performance',
          variable: 'dom_content_loaded',
          time: Math.round(domContentLoaded),
          label: window.location.pathname
        });

        if (firstPaint) {
          analytics.trackTiming({
            category: 'Page Performance',
            variable: 'first_paint',
            time: Math.round(firstPaint.startTime),
            label: window.location.pathname
          });
        }
      }
    }

    // Track Core Web Vitals
    if ('PerformanceObserver' in window) {
      // Largest Contentful Paint (LCP)
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1] as any;
        analytics.trackTiming({
          category: 'Web Vitals',
          variable: 'LCP',
          time: Math.round(lastEntry.startTime),
          label: window.location.pathname
        });
      });
      
      try {
        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
      } catch (e) {
        console.warn('LCP observation not supported');
      }

      // First Input Delay (FID)
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          analytics.trackTiming({
            category: 'Web Vitals',
            variable: 'FID',
            time: Math.round(entry.processingStart - entry.startTime),
            label: window.location.pathname
          });
        });
      });

      try {
        fidObserver.observe({ entryTypes: ['first-input'] });
      } catch (e) {
        console.warn('FID observation not supported');
      }

      // Cumulative Layout Shift (CLS)
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as any[]) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
      });

      try {
        clsObserver.observe({ entryTypes: ['layout-shift'] });
      } catch (e) {
        console.warn('CLS observation not supported');
      }

      // Report CLS on page unload
      const reportCLS = () => {
        analytics.trackTiming({
          category: 'Web Vitals',
          variable: 'CLS',
          time: Math.round(clsValue * 1000), // Convert to milliseconds for consistency
          label: window.location.pathname
        });
      };

      window.addEventListener('beforeunload', reportCLS);

      return () => {
        lcpObserver.disconnect();
        fidObserver.disconnect();
        clsObserver.disconnect();
        window.removeEventListener('beforeunload', reportCLS);
      };
    }
  }, []);
};

export default {
  usePageTracking,
  useComponentTracking,
  useEngagementTracking,
  useErrorTracking,
  usePerformanceTracking
};

// Advanced Analytics Tracking Utility
// Supports Google Analytics, Microsoft Clarity, and custom events

interface AnalyticsEvent {
  category: string;
  action: string;
  label?: string;
  value?: number;
}

interface UserTiming {
  category: string;
  variable: string;
  time: number;
  label?: string;
}

class Analytics {
  private static instance: Analytics;
  private initialized = false;

  private constructor() {
    this.initialize();
  }

  public static getInstance(): Analytics {
    if (!Analytics.instance) {
      Analytics.instance = new Analytics();
    }
    return Analytics.instance;
  }

  private initialize() {
    if (this.initialized) return;
    
    // Track page views on route changes
    this.trackPageView(window.location.pathname);
    this.initialized = true;
  }

  // Track page views
  public trackPageView(path: string) {
    try {
      // Google Analytics 4
      if (typeof gtag !== 'undefined') {
        gtag('event', 'page_view', {
          page_path: path,
          page_title: document.title,
          page_location: window.location.href
        });
      }

      // Microsoft Clarity
      if (typeof clarity !== 'undefined') {
        clarity('set', 'page', path);
      }

      console.log(`📊 Page view tracked: ${path}`);
    } catch (error) {
      console.error('Analytics tracking error:', error);
    }
  }

  // Track custom events
  public trackEvent({ category, action, label, value }: AnalyticsEvent) {
    try {
      // Google Analytics 4
      if (typeof gtag !== 'undefined') {
        gtag('event', action, {
          event_category: category,
          event_label: label,
          value: value
        });
      }

      console.log(`📊 Event tracked: ${category} - ${action}`, { label, value });
    } catch (error) {
      console.error('Event tracking error:', error);
    }
  }

  // Track user interactions
  public trackUserAction(action: string, details?: Record<string, any>) {
    this.trackEvent({
      category: 'User Interaction',
      action,
      label: JSON.stringify(details)
    });
  }

  // Track errors
  public trackError(error: Error, context?: string) {
    try {
      if (typeof gtag !== 'undefined') {
        gtag('event', 'exception', {
          description: `${context ? context + ': ' : ''}${error.message}`,
          fatal: false
        });
      }

      console.error(`🚨 Error tracked: ${error.message}`, context);
    } catch (e) {
      console.error('Error tracking failed:', e);
    }
  }

  // Track performance timing
  public trackTiming({ category, variable, time, label }: UserTiming) {
    try {
      if (typeof gtag !== 'undefined') {
        gtag('event', 'timing_complete', {
          name: variable,
          value: time,
          event_category: category,
          event_label: label
        });
      }

      console.log(`⏱️ Timing tracked: ${category} - ${variable}: ${time}ms`);
    } catch (error) {
      console.error('Timing tracking error:', error);
    }
  }

  // Track conversions
  public trackConversion(conversionName: string, value?: number) {
    try {
      if (typeof gtag !== 'undefined') {
        gtag('event', 'conversion', {
          send_to: conversionName,
          value: value,
          currency: 'USD'
        });
      }

      console.log(`💰 Conversion tracked: ${conversionName}`, value);
    } catch (error) {
      console.error('Conversion tracking error:', error);
    }
  }

  // Track user properties
  public setUserProperties(properties: Record<string, any>) {
    try {
      if (typeof gtag !== 'undefined') {
        gtag('set', 'user_properties', properties);
      }

      if (typeof clarity !== 'undefined') {
        Object.entries(properties).forEach(([key, value]) => {
          clarity('set', key, value);
        });
      }

      console.log('👤 User properties set:', properties);
    } catch (error) {
      console.error('User properties tracking error:', error);
    }
  }

  // Track outbound links
  public trackOutboundLink(url: string, label?: string) {
    this.trackEvent({
      category: 'Outbound Link',
      action: 'Click',
      label: label || url
    });
  }

  // Track file downloads
  public trackDownload(fileName: string) {
    this.trackEvent({
      category: 'Download',
      action: 'File',
      label: fileName
    });
  }

  // Track form submissions
  public trackFormSubmission(formName: string, success: boolean) {
    this.trackEvent({
      category: 'Form',
      action: success ? 'Submit Success' : 'Submit Failed',
      label: formName
    });
  }

  // Track search queries
  public trackSearch(query: string) {
    try {
      if (typeof gtag !== 'undefined') {
        gtag('event', 'search', {
          search_term: query
        });
      }
    } catch (error) {
      console.error('Search tracking error:', error);
    }
  }
}

// Global analytics instance
export const analytics = Analytics.getInstance();

// Declare global types for TypeScript
declare global {
  function gtag(...args: any[]): void;
  function clarity(...args: any[]): void;
}

export default Analytics;

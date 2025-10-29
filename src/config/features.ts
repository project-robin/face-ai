/**
 * Feature Flags Configuration
 * 
 * Controls which features are enabled in the application.
 * Use environment variables to toggle features without code changes.
 */

export const FEATURES = {
  /**
   * Use MCP (Model Context Protocol) for Google Calendar integration
   * 
   * When true: Uses new MCP-based calendar integration
   * When false: Uses legacy OAuth + googleapis implementation
   * 
   * Default: false (safe fallback to legacy)
   */
  USE_MCP_CALENDAR: import.meta.env.VITE_USE_MCP_CALENDAR === 'true' || false,

  /**
   * Enable AI-powered calendar scheduling
   * 
   * Requires USE_MCP_CALENDAR to be true
   * Adds natural language scheduling capabilities
   * 
   * Default: false
   */
  USE_AI_SCHEDULING: import.meta.env.VITE_USE_AI_SCHEDULING === 'true' || false,

  /**
   * Enable debug logging for calendar operations
   * 
   * When true: Logs detailed calendar operation info to console
   * When false: Only logs errors
   * 
   * Default: false (true in development)
   */
  DEBUG_CALENDAR: import.meta.env.VITE_DEBUG_CALENDAR === 'true' || import.meta.env.DEV || false,
} as const;

// Type-safe feature flag access
export type FeatureFlags = typeof FEATURES;

/**
 * Check if a feature is enabled
 * 
 * @param feature - Name of the feature to check
 * @returns boolean indicating if feature is enabled
 */
export function isFeatureEnabled(feature: keyof FeatureFlags): boolean {
  return FEATURES[feature] as boolean;
}

/**
 * Log feature flag status (for debugging)
 */
if (FEATURES.DEBUG_CALENDAR) {
  console.log('[FEATURES] Current feature flags:', FEATURES);
}

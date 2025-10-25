/**
 * Centralized API Configuration
 * 
 * This module provides a single source of truth for API URL configuration.
 * 
 * IMPORTANT:
 * - In production (Vercel), uses relative paths (empty string) to call serverless functions
 * - In development, uses localhost backend server
 * - All API calls should use this constant instead of hardcoding URLs
 */

/**
 * Base API URL for backend requests
 * 
 * Production (Vercel): '' (empty string) - uses relative paths like '/api/analyze'
 * Development: 'http://localhost:3001' - uses Express backend server
 */
export const API_URL = import.meta.env.PROD 
  ? '' 
  : (import.meta.env.VITE_API_URL || 'http://localhost:3001');

/**
 * Helper function to construct full API endpoint URL
 * @param endpoint - API endpoint path (e.g., '/api/analyze')
 * @returns Full URL for the API endpoint
 */
export function getApiUrl(endpoint: string): string {
  // Ensure endpoint starts with /
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_URL}${normalizedEndpoint}`;
}

/**
 * Check if running in production environment
 */
export const isProduction = import.meta.env.PROD;

/**
 * Check if running in development environment
 */
export const isDevelopment = !import.meta.env.PROD;


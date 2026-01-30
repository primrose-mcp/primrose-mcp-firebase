/**
 * Environment Bindings
 *
 * Type definitions for Cloudflare Worker environment variables and bindings.
 *
 * MULTI-TENANT ARCHITECTURE:
 * This server supports multiple Firebase projects. Tenant-specific credentials
 * (access tokens, project IDs) are passed via request headers, NOT stored in
 * wrangler secrets. This allows a single server instance to serve multiple
 * Firebase projects.
 *
 * Request Headers:
 * - X-Firebase-Access-Token: OAuth2 access token (from service account)
 * - X-Firebase-Project-ID: Firebase project ID
 * - X-Firebase-Database-URL: (Optional) Realtime Database URL
 */

// =============================================================================
// Tenant Credentials (parsed from request headers)
// =============================================================================

export interface TenantCredentials {
  /** OAuth2 access token (from X-Firebase-Access-Token header) */
  accessToken: string;

  /** Firebase project ID (from X-Firebase-Project-ID header) */
  projectId: string;

  /** Realtime Database URL (from X-Firebase-Database-URL header) */
  databaseUrl?: string;

  /** Storage bucket name (from X-Firebase-Storage-Bucket header) */
  storageBucket?: string;
}

/**
 * Parse tenant credentials from request headers
 */
export function parseTenantCredentials(request: Request): TenantCredentials {
  const headers = request.headers;

  return {
    accessToken: headers.get('X-Firebase-Access-Token') || '',
    projectId: headers.get('X-Firebase-Project-ID') || '',
    databaseUrl: headers.get('X-Firebase-Database-URL') || undefined,
    storageBucket: headers.get('X-Firebase-Storage-Bucket') || undefined,
  };
}

/**
 * Validate that required credentials are present
 */
export function validateCredentials(credentials: TenantCredentials): void {
  if (!credentials.accessToken) {
    throw new Error(
      'Missing credentials. Provide X-Firebase-Access-Token header with a valid OAuth2 access token.'
    );
  }
  if (!credentials.projectId) {
    throw new Error('Missing credentials. Provide X-Firebase-Project-ID header.');
  }
}

// =============================================================================
// Environment Configuration (from wrangler.jsonc vars and bindings)
// =============================================================================

export interface Env {
  // ===========================================================================
  // Environment Variables (from wrangler.jsonc vars)
  // ===========================================================================

  /** Maximum character limit for responses */
  CHARACTER_LIMIT: string;

  /** Default page size for list operations */
  DEFAULT_PAGE_SIZE: string;

  /** Maximum page size allowed */
  MAX_PAGE_SIZE: string;

  // ===========================================================================
  // Bindings
  // ===========================================================================

  /** KV namespace for caching (optional) */
  CACHE_KV?: KVNamespace;

  /** Durable Object namespace for MCP sessions */
  MCP_SESSIONS?: DurableObjectNamespace;

  /** Cloudflare AI binding (optional) */
  AI?: Ai;
}

// ===========================================================================
// Helper Functions
// ===========================================================================

/**
 * Get a numeric environment value with a default
 */
export function getEnvNumber(env: Env, key: keyof Env, defaultValue: number): number {
  const value = env[key];
  if (typeof value === 'string') {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? defaultValue : parsed;
  }
  return defaultValue;
}

/**
 * Get the character limit from environment
 */
export function getCharacterLimit(env: Env): number {
  return getEnvNumber(env, 'CHARACTER_LIMIT', 50000);
}

/**
 * Get the default page size from environment
 */
export function getDefaultPageSize(env: Env): number {
  return getEnvNumber(env, 'DEFAULT_PAGE_SIZE', 20);
}

/**
 * Get the maximum page size from environment
 */
export function getMaxPageSize(env: Env): number {
  return getEnvNumber(env, 'MAX_PAGE_SIZE', 100);
}

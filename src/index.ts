/**
 * Firebase MCP Server - Main Entry Point
 *
 * This file sets up the MCP server using Cloudflare's Agents SDK.
 * It supports both stateless (McpServer) and stateful (McpAgent) modes.
 *
 * MULTI-TENANT ARCHITECTURE:
 * Tenant credentials (access tokens, project IDs) are parsed from request headers,
 * allowing a single server deployment to serve multiple Firebase projects.
 *
 * Required Headers:
 * - X-Firebase-Access-Token: OAuth2 access token from service account
 * - X-Firebase-Project-ID: Firebase project ID
 *
 * Optional Headers:
 * - X-Firebase-Database-URL: Realtime Database URL (for RTDB operations)
 * - X-Firebase-Storage-Bucket: Storage bucket name
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { McpAgent } from 'agents/mcp';
import { createFirebaseClient } from './client.js';
import {
  registerAuthTools,
  registerFcmTools,
  registerFirestoreTools,
  registerRemoteConfigTools,
  registerRtdbTools,
  registerStorageTools,
} from './tools/index.js';
import {
  type Env,
  type TenantCredentials,
  parseTenantCredentials,
  validateCredentials,
} from './types/env.js';

// =============================================================================
// MCP Server Configuration
// =============================================================================

const SERVER_NAME = 'firebase-mcp-server';
const SERVER_VERSION = '1.0.0';

// =============================================================================
// MCP Agent (Stateful - uses Durable Objects)
// =============================================================================

/**
 * McpAgent provides stateful MCP sessions backed by Durable Objects.
 *
 * NOTE: For multi-tenant deployments, use the stateless mode instead.
 * The stateful McpAgent is better suited for single-tenant deployments where
 * credentials can be stored as wrangler secrets.
 */
export class FirebaseMcpAgent extends McpAgent<Env> {
  server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  async init() {
    throw new Error(
      'Stateful mode (McpAgent) is not supported for multi-tenant deployments. ' +
        'Use the stateless /mcp endpoint with X-Firebase-Access-Token header instead.'
    );
  }
}

// =============================================================================
// Stateless MCP Server (Recommended - no Durable Objects needed)
// =============================================================================

/**
 * Creates a stateless MCP server instance with tenant-specific credentials.
 *
 * MULTI-TENANT: Each request provides credentials via headers, allowing
 * a single server deployment to serve multiple Firebase projects.
 *
 * @param credentials - Tenant credentials parsed from request headers
 */
function createStatelessServer(credentials: TenantCredentials): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  // Create client with tenant-specific credentials
  const client = createFirebaseClient(credentials);

  // Register all Firebase tools
  registerFirestoreTools(server, client);
  registerAuthTools(server, client);
  registerRtdbTools(server, client);
  registerStorageTools(server, client);
  registerFcmTools(server, client);
  registerRemoteConfigTools(server, client);

  // Test connection tool
  server.tool(
    'firebase_test_connection',
    'Test the connection to Firebase APIs',
    {},
    async () => {
      try {
        const result = await client.testConnection();
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  return server;
}

// =============================================================================
// Worker Export
// =============================================================================

export default {
  /**
   * Main fetch handler for the Worker
   */
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', server: SERVER_NAME }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ==========================================================================
    // Stateless MCP with Streamable HTTP (Recommended for multi-tenant)
    // ==========================================================================
    if (url.pathname === '/mcp' && request.method === 'POST') {
      // Parse tenant credentials from request headers
      const credentials = parseTenantCredentials(request);

      // Validate credentials are present
      try {
        validateCredentials(credentials);
      } catch (error) {
        return new Response(
          JSON.stringify({
            error: 'Unauthorized',
            message: error instanceof Error ? error.message : 'Invalid credentials',
            required_headers: ['X-Firebase-Access-Token', 'X-Firebase-Project-ID'],
          }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      // Create server with tenant-specific credentials
      const server = createStatelessServer(credentials);

      // Import and use createMcpHandler for streamable HTTP
      const { createMcpHandler } = await import('agents/mcp');
      const handler = createMcpHandler(server);
      return handler(request, env, ctx);
    }

    // SSE endpoint for legacy clients
    if (url.pathname === '/sse') {
      return new Response('SSE endpoint requires Durable Objects. Enable in wrangler.jsonc.', {
        status: 501,
      });
    }

    // Default response
    return new Response(
      JSON.stringify({
        name: SERVER_NAME,
        version: SERVER_VERSION,
        description: 'Multi-tenant Firebase MCP Server',
        endpoints: {
          mcp: '/mcp (POST) - Streamable HTTP MCP endpoint',
          health: '/health - Health check',
        },
        authentication: {
          description: 'Pass tenant credentials via request headers',
          required_headers: {
            'X-Firebase-Access-Token': 'OAuth2 access token from service account',
            'X-Firebase-Project-ID': 'Firebase project ID',
          },
          optional_headers: {
            'X-Firebase-Database-URL': 'Realtime Database URL (for RTDB operations)',
            'X-Firebase-Storage-Bucket': 'Storage bucket name',
          },
        },
        tools: {
          firestore: [
            'firebase_firestore_list',
            'firebase_firestore_get',
            'firebase_firestore_create',
            'firebase_firestore_update',
            'firebase_firestore_delete',
            'firebase_firestore_query',
            'firebase_firestore_batch_get',
            'firebase_firestore_list_collections',
            'firebase_firestore_list_indexes',
            'firebase_firestore_create_index',
          ],
          auth: [
            'firebase_auth_list_users',
            'firebase_auth_get_user',
            'firebase_auth_get_user_by_email',
            'firebase_auth_get_user_by_phone',
            'firebase_auth_create_user',
            'firebase_auth_update_user',
            'firebase_auth_delete_user',
            'firebase_auth_delete_users',
            'firebase_auth_send_email_verification',
            'firebase_auth_send_password_reset',
            'firebase_auth_set_custom_claims',
          ],
          rtdb: [
            'firebase_rtdb_get',
            'firebase_rtdb_set',
            'firebase_rtdb_update',
            'firebase_rtdb_push',
            'firebase_rtdb_delete',
          ],
          storage: [
            'firebase_storage_list_buckets',
            'firebase_storage_get_bucket',
            'firebase_storage_list_objects',
            'firebase_storage_get_object',
            'firebase_storage_delete_object',
            'firebase_storage_copy_object',
            'firebase_storage_update_metadata',
          ],
          fcm: [
            'firebase_fcm_send_to_token',
            'firebase_fcm_send_to_topic',
            'firebase_fcm_send',
          ],
          remoteConfig: [
            'firebase_remoteconfig_get',
            'firebase_remoteconfig_update',
            'firebase_remoteconfig_rollback',
            'firebase_remoteconfig_list_versions',
          ],
          general: ['firebase_test_connection'],
        },
      }),
      {
        headers: { 'Content-Type': 'application/json' },
      }
    );
  },
};

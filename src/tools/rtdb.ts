/**
 * Realtime Database Tools
 *
 * MCP tools for Firebase Realtime Database operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { FirebaseClient } from '../client.js';
import { formatError } from '../utils/formatters.js';

/**
 * Register all Realtime Database tools
 */
export function registerRtdbTools(server: McpServer, client: FirebaseClient): void {
  // ===========================================================================
  // Get Data
  // ===========================================================================
  server.tool(
    'firebase_rtdb_get',
    `Read data from a Realtime Database path.

Args:
  - path: Database path (e.g., "users/uid123" or "posts")
  - orderBy: Field to order by (requires index)
  - limitToFirst: Limit to first N results
  - limitToLast: Limit to last N results
  - startAt: Start at value (for pagination)
  - endAt: End at value (for pagination)
  - equalTo: Filter by exact value
  - shallow: Return only keys (no nested data)

Returns:
  The data at the specified path.`,
    {
      path: z.string().describe('Database path'),
      orderBy: z.string().optional().describe('Field to order by'),
      limitToFirst: z.number().int().min(1).optional().describe('Limit to first N'),
      limitToLast: z.number().int().min(1).optional().describe('Limit to last N'),
      startAt: z.union([z.string(), z.number(), z.boolean()]).optional().describe('Start at value'),
      endAt: z.union([z.string(), z.number(), z.boolean()]).optional().describe('End at value'),
      equalTo: z.union([z.string(), z.number(), z.boolean()]).optional().describe('Equal to value'),
      shallow: z.boolean().default(false).describe('Return only keys'),
    },
    async ({ path, ...params }) => {
      try {
        const data = await client.rtdbGet(path, params);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ path, data }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Set Data
  // ===========================================================================
  server.tool(
    'firebase_rtdb_set',
    `Write data to a Realtime Database path (overwrites existing data).

Args:
  - path: Database path
  - data: Data to write (any JSON value)

Returns:
  Confirmation of write.`,
    {
      path: z.string().describe('Database path'),
      data: z.unknown().describe('Data to write'),
    },
    async ({ path, data }) => {
      try {
        await client.rtdbSet(path, data);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Data written to ${path}` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Data
  // ===========================================================================
  server.tool(
    'firebase_rtdb_update',
    `Update specific fields at a Realtime Database path (merges with existing data).

Args:
  - path: Database path
  - data: Fields to update (object with key-value pairs)

Returns:
  Confirmation of update.`,
    {
      path: z.string().describe('Database path'),
      data: z.record(z.string(), z.unknown()).describe('Fields to update'),
    },
    async ({ path, data }) => {
      try {
        await client.rtdbUpdate(path, data);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Data updated at ${path}` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Push Data
  // ===========================================================================
  server.tool(
    'firebase_rtdb_push',
    `Push a new item to a Realtime Database list (auto-generates unique key).

Args:
  - path: Database path to the list
  - data: Data to push

Returns:
  The generated key for the new item.`,
    {
      path: z.string().describe('Database path to list'),
      data: z.unknown().describe('Data to push'),
    },
    async ({ path, data }) => {
      try {
        const result = await client.rtdbPush(path, data);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Data pushed to ${path}`,
                key: result.name,
                fullPath: `${path}/${result.name}`,
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Data
  // ===========================================================================
  server.tool(
    'firebase_rtdb_delete',
    `Delete data at a Realtime Database path.

Args:
  - path: Database path to delete

Returns:
  Confirmation of deletion.`,
    {
      path: z.string().describe('Database path to delete'),
    },
    async ({ path }) => {
      try {
        await client.rtdbDelete(path);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Data deleted at ${path}` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}

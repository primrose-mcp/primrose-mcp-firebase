/**
 * Firebase Remote Config Tools
 *
 * MCP tools for managing Remote Config templates.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { FirebaseClient } from '../client.js';
import type { RemoteConfigTemplate } from '../types/entities.js';
import { formatError } from '../utils/formatters.js';

/**
 * Register all Remote Config tools
 */
export function registerRemoteConfigTools(server: McpServer, client: FirebaseClient): void {
  // ===========================================================================
  // Get Remote Config
  // ===========================================================================
  server.tool(
    'firebase_remoteconfig_get',
    `Get the current Remote Config template.

Returns:
  The Remote Config template with parameters, conditions, and version info.`,
    {},
    async () => {
      try {
        const template = await client.remoteConfigGet();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ template }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Remote Config
  // ===========================================================================
  server.tool(
    'firebase_remoteconfig_update',
    `Update the Remote Config template.

Args:
  - template: The updated template object with parameters and conditions
  - etag: ETag from the previous get operation (for concurrency control)

Returns:
  The updated Remote Config template.`,
    {
      template: z.object({
        conditions: z.array(z.object({
          name: z.string(),
          expression: z.string(),
          tagColor: z.string().optional(),
        })).optional(),
        parameters: z.record(z.string(), z.object({
          defaultValue: z.object({
            value: z.string().optional(),
            useInAppDefault: z.boolean().optional(),
          }).optional(),
          conditionalValues: z.record(z.string(), z.object({
            value: z.string().optional(),
            useInAppDefault: z.boolean().optional(),
          })).optional(),
          description: z.string().optional(),
          valueType: z.enum(['STRING', 'NUMBER', 'BOOLEAN', 'JSON']).optional(),
        })).optional(),
        parameterGroups: z.record(z.string(), z.object({
          description: z.string().optional(),
          parameters: z.record(z.string(), z.object({
            defaultValue: z.object({
              value: z.string().optional(),
              useInAppDefault: z.boolean().optional(),
            }).optional(),
            description: z.string().optional(),
          })).optional(),
        })).optional(),
      }).describe('Updated template'),
      etag: z.string().describe('ETag from previous get (use * to force update)'),
    },
    async ({ template, etag }) => {
      try {
        const updated = await client.remoteConfigUpdate(template as RemoteConfigTemplate, etag);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: 'Remote Config template updated',
                template: updated,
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
  // Rollback Remote Config
  // ===========================================================================
  server.tool(
    'firebase_remoteconfig_rollback',
    `Rollback Remote Config to a previous version.

Args:
  - versionNumber: Version number to rollback to

Returns:
  The rolled-back Remote Config template.`,
    {
      versionNumber: z.string().describe('Version number to rollback to'),
    },
    async ({ versionNumber }) => {
      try {
        const template = await client.remoteConfigRollback(versionNumber);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Remote Config rolled back to version ${versionNumber}`,
                template,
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
  // List Remote Config Versions
  // ===========================================================================
  server.tool(
    'firebase_remoteconfig_list_versions',
    `List Remote Config version history.

Args:
  - pageSize: Number of versions to return (default: 10)
  - pageToken: Pagination token

Returns:
  List of version history entries.`,
    {
      pageSize: z.number().int().min(1).max(100).default(10).describe('Number of versions'),
      pageToken: z.string().optional().describe('Pagination token'),
    },
    async ({ pageSize, pageToken }) => {
      try {
        const result = await client.remoteConfigListVersions({ pageSize, pageToken });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                versions: result.versions,
                nextPageToken: result.nextPageToken,
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}

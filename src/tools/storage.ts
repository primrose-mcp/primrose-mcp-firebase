/**
 * Cloud Storage Tools
 *
 * MCP tools for Firebase/Google Cloud Storage operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { FirebaseClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all Cloud Storage tools
 */
export function registerStorageTools(server: McpServer, client: FirebaseClient): void {
  // ===========================================================================
  // List Buckets
  // ===========================================================================
  server.tool(
    'firebase_storage_list_buckets',
    `List all Cloud Storage buckets in the project.

Returns:
  List of storage buckets with metadata.`,
    {},
    async () => {
      try {
        const buckets = await client.storageListBuckets();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ buckets }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Bucket
  // ===========================================================================
  server.tool(
    'firebase_storage_get_bucket',
    `Get metadata for a Cloud Storage bucket.

Args:
  - bucketName: Name of the bucket

Returns:
  Bucket metadata.`,
    {
      bucketName: z.string().describe('Bucket name'),
    },
    async ({ bucketName }) => {
      try {
        const bucket = await client.storageGetBucket(bucketName);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ bucket }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Objects
  // ===========================================================================
  server.tool(
    'firebase_storage_list_objects',
    `List objects in a Cloud Storage bucket.

Args:
  - bucketName: Name of the bucket
  - prefix: Filter objects by prefix (folder path)
  - delimiter: Delimiter for hierarchical listing (usually "/")
  - maxResults: Maximum objects to return (1-1000)
  - pageToken: Pagination token
  - format: Response format

Returns:
  List of objects and prefixes (folders).`,
    {
      bucketName: z.string().describe('Bucket name'),
      prefix: z.string().optional().describe('Filter by prefix'),
      delimiter: z.string().optional().describe('Delimiter for hierarchy'),
      maxResults: z.number().int().min(1).max(1000).default(100).describe('Max results'),
      pageToken: z.string().optional().describe('Pagination token'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ bucketName, prefix, delimiter, maxResults, pageToken, format }) => {
      try {
        const result = await client.storageListObjects(bucketName, {
          prefix,
          delimiter,
          maxResults,
          pageToken,
        });
        return formatResponse(
          { items: result.items, nextPageToken: result.nextPageToken, prefixes: result.prefixes },
          format,
          'objects'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Object Metadata
  // ===========================================================================
  server.tool(
    'firebase_storage_get_object',
    `Get metadata for a Cloud Storage object.

Args:
  - bucketName: Name of the bucket
  - objectName: Name/path of the object

Returns:
  Object metadata including size, content type, timestamps.`,
    {
      bucketName: z.string().describe('Bucket name'),
      objectName: z.string().describe('Object name/path'),
    },
    async ({ bucketName, objectName }) => {
      try {
        const object = await client.storageGetObject(bucketName, objectName);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ object }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Object
  // ===========================================================================
  server.tool(
    'firebase_storage_delete_object',
    `Delete an object from Cloud Storage.

Args:
  - bucketName: Name of the bucket
  - objectName: Name/path of the object to delete

Returns:
  Confirmation of deletion.`,
    {
      bucketName: z.string().describe('Bucket name'),
      objectName: z.string().describe('Object name/path'),
    },
    async ({ bucketName, objectName }) => {
      try {
        await client.storageDeleteObject(bucketName, objectName);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Object ${objectName} deleted from ${bucketName}`,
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
  // Copy Object
  // ===========================================================================
  server.tool(
    'firebase_storage_copy_object',
    `Copy an object within or between buckets.

Args:
  - sourceBucket: Source bucket name
  - sourceObject: Source object path
  - destBucket: Destination bucket name
  - destObject: Destination object path

Returns:
  The copied object metadata.`,
    {
      sourceBucket: z.string().describe('Source bucket'),
      sourceObject: z.string().describe('Source object path'),
      destBucket: z.string().describe('Destination bucket'),
      destObject: z.string().describe('Destination object path'),
    },
    async ({ sourceBucket, sourceObject, destBucket, destObject }) => {
      try {
        const object = await client.storageCopyObject(
          sourceBucket,
          sourceObject,
          destBucket,
          destObject
        );
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Object copied to ${destBucket}/${destObject}`,
                object,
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
  // Update Object Metadata
  // ===========================================================================
  server.tool(
    'firebase_storage_update_metadata',
    `Update custom metadata for a Cloud Storage object.

Args:
  - bucketName: Name of the bucket
  - objectName: Name/path of the object
  - metadata: Custom metadata key-value pairs

Returns:
  The updated object metadata.`,
    {
      bucketName: z.string().describe('Bucket name'),
      objectName: z.string().describe('Object name/path'),
      metadata: z.record(z.string(), z.string()).describe('Custom metadata'),
    },
    async ({ bucketName, objectName, metadata }) => {
      try {
        const object = await client.storageUpdateObjectMetadata(bucketName, objectName, metadata);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: 'Object metadata updated',
                object,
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

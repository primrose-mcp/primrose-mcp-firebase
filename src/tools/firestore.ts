/**
 * Firestore Tools
 *
 * MCP tools for Firestore document and collection management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { FirebaseClient } from '../client.js';
import type { FirestoreFilterOperator } from '../types/entities.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all Firestore-related tools
 */
export function registerFirestoreTools(server: McpServer, client: FirebaseClient): void {
  // ===========================================================================
  // List Documents
  // ===========================================================================
  server.tool(
    'firebase_firestore_list',
    `List documents in a Firestore collection.

Args:
  - collectionPath: Path to the collection (e.g., "users" or "users/uid/posts")
  - pageSize: Number of documents to return (1-100, default: 20)
  - pageToken: Pagination token from previous response
  - format: Response format ('json' or 'markdown')

Returns:
  List of documents with their fields and metadata.`,
    {
      collectionPath: z.string().describe('Path to the collection'),
      pageSize: z.number().int().min(1).max(100).default(20).describe('Number of documents to return'),
      pageToken: z.string().optional().describe('Pagination token'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ collectionPath, pageSize, pageToken, format }) => {
      try {
        const result = await client.firestoreListDocuments(collectionPath, { pageSize, pageToken });
        return formatResponse({ items: result.documents, nextPageToken: result.nextPageToken }, format, 'documents');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Document
  // ===========================================================================
  server.tool(
    'firebase_firestore_get',
    `Get a single Firestore document by path.

Args:
  - documentPath: Full path to the document (e.g., "users/uid123")
  - format: Response format ('json' or 'markdown')

Returns:
  The document with all fields and metadata.`,
    {
      documentPath: z.string().describe('Path to the document'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ documentPath, format }) => {
      try {
        const document = await client.firestoreGetDocument(documentPath);
        return formatResponse(document, format, 'document');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Document
  // ===========================================================================
  server.tool(
    'firebase_firestore_create',
    `Create a new document in a Firestore collection.

Args:
  - collectionPath: Path to the collection
  - fields: Document fields as a JSON object
  - documentId: Optional custom document ID (auto-generated if not provided)

Returns:
  The created document.`,
    {
      collectionPath: z.string().describe('Path to the collection'),
      fields: z.record(z.string(), z.unknown()).describe('Document fields'),
      documentId: z.string().optional().describe('Custom document ID'),
    },
    async ({ collectionPath, fields, documentId }) => {
      try {
        const document = await client.firestoreCreateDocument(collectionPath, fields, documentId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Document created', document }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Document
  // ===========================================================================
  server.tool(
    'firebase_firestore_update',
    `Update an existing Firestore document.

Args:
  - documentPath: Path to the document
  - fields: Fields to update as a JSON object
  - updateMask: Optional list of field paths to update (updates all provided fields if not specified)

Returns:
  The updated document.`,
    {
      documentPath: z.string().describe('Path to the document'),
      fields: z.record(z.string(), z.unknown()).describe('Fields to update'),
      updateMask: z.array(z.string()).optional().describe('Field paths to update'),
    },
    async ({ documentPath, fields, updateMask }) => {
      try {
        const document = await client.firestoreUpdateDocument(documentPath, fields, updateMask);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Document updated', document }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Document
  // ===========================================================================
  server.tool(
    'firebase_firestore_delete',
    `Delete a Firestore document.

Args:
  - documentPath: Path to the document

Returns:
  Confirmation of deletion.`,
    {
      documentPath: z.string().describe('Path to the document'),
    },
    async ({ documentPath }) => {
      try {
        await client.firestoreDeleteDocument(documentPath);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Document ${documentPath} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Query Documents
  // ===========================================================================
  server.tool(
    'firebase_firestore_query',
    `Query documents in a Firestore collection.

Args:
  - collectionPath: Path to the collection
  - where: Array of filter conditions [{ field, op, value }]
    - op: LESS_THAN, LESS_THAN_OR_EQUAL, GREATER_THAN, GREATER_THAN_OR_EQUAL, EQUAL, NOT_EQUAL, ARRAY_CONTAINS, ARRAY_CONTAINS_ANY, IN, NOT_IN
  - orderBy: Array of ordering [{ field, direction: "ASCENDING" | "DESCENDING" }]
  - limit: Maximum number of documents to return
  - offset: Number of documents to skip
  - format: Response format

Returns:
  Matching documents.`,
    {
      collectionPath: z.string().describe('Path to the collection'),
      where: z.array(z.object({
        field: z.string(),
        op: z.enum(['LESS_THAN', 'LESS_THAN_OR_EQUAL', 'GREATER_THAN', 'GREATER_THAN_OR_EQUAL', 'EQUAL', 'NOT_EQUAL', 'ARRAY_CONTAINS', 'ARRAY_CONTAINS_ANY', 'IN', 'NOT_IN']),
        value: z.unknown(),
      })).optional().describe('Filter conditions'),
      orderBy: z.array(z.object({
        field: z.string(),
        direction: z.enum(['ASCENDING', 'DESCENDING']),
      })).optional().describe('Order by fields'),
      limit: z.number().int().min(1).max(1000).optional().describe('Maximum documents to return'),
      offset: z.number().int().min(0).optional().describe('Documents to skip'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ collectionPath, where, orderBy, limit, offset, format }) => {
      try {
        const documents = await client.firestoreQuery(collectionPath, {
          where: where?.map(w => ({ field: w.field, op: w.op as FirestoreFilterOperator, value: w.value })),
          orderBy,
          limit,
          offset,
        });
        return formatResponse({ items: documents }, format, 'documents');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Batch Get Documents
  // ===========================================================================
  server.tool(
    'firebase_firestore_batch_get',
    `Get multiple documents by their paths in a single request.

Args:
  - documentPaths: Array of document paths to retrieve
  - format: Response format

Returns:
  The requested documents.`,
    {
      documentPaths: z.array(z.string()).min(1).max(100).describe('Array of document paths'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ documentPaths, format }) => {
      try {
        const documents = await client.firestoreBatchGet(documentPaths);
        return formatResponse({ items: documents }, format, 'documents');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Collection IDs
  // ===========================================================================
  server.tool(
    'firebase_firestore_list_collections',
    `List collection IDs under a document or at the database root.

Args:
  - documentPath: Optional document path (lists root collections if not provided)
  - format: Response format

Returns:
  List of collection IDs.`,
    {
      documentPath: z.string().optional().describe('Document path (omit for root collections)'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ documentPath, format }) => {
      try {
        const collections = await client.firestoreListCollectionIds(documentPath);
        return formatResponse(collections, format, 'collections');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Indexes
  // ===========================================================================
  server.tool(
    'firebase_firestore_list_indexes',
    `List all composite indexes in the Firestore database.

Returns:
  List of indexes with their configuration.`,
    {},
    async () => {
      try {
        const indexes = await client.firestoreListIndexes();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ indexes }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Index
  // ===========================================================================
  server.tool(
    'firebase_firestore_create_index',
    `Create a composite index in Firestore.

Args:
  - queryScope: COLLECTION or COLLECTION_GROUP
  - fields: Array of field configurations [{ fieldPath, order?, arrayConfig? }]

Returns:
  The created index (may be in CREATING state).`,
    {
      queryScope: z.enum(['COLLECTION', 'COLLECTION_GROUP']).describe('Index query scope'),
      fields: z.array(z.object({
        fieldPath: z.string(),
        order: z.enum(['ASCENDING', 'DESCENDING']).optional(),
        arrayConfig: z.enum(['CONTAINS']).optional(),
      })).min(2).describe('Index fields'),
    },
    async ({ queryScope, fields }) => {
      try {
        const index = await client.firestoreCreateIndex({
          queryScope,
          fields,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Index creation initiated', index }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}

/**
 * Response Formatting Utilities
 *
 * Helpers for formatting tool responses in JSON or Markdown.
 */

import type { FirebaseUser, FirestoreDocument, PaginatedResponse, ResponseFormat, StorageObject } from '../types/entities.js';
import { FirebaseApiError, formatErrorForLogging } from './errors.js';

/**
 * MCP tool response type
 * Note: Index signature required for MCP SDK 1.25+ compatibility
 */
export interface ToolResponse {
  [key: string]: unknown;
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

/**
 * Format a successful response
 */
export function formatResponse(
  data: unknown,
  format: ResponseFormat,
  entityType: string
): ToolResponse {
  if (format === 'markdown') {
    return {
      content: [{ type: 'text', text: formatAsMarkdown(data, entityType) }],
    };
  }
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

/**
 * Format an error response
 */
export function formatError(error: unknown): ToolResponse {
  const errorInfo = formatErrorForLogging(error);

  let message: string;
  if (error instanceof FirebaseApiError) {
    message = `Error: ${error.message}`;
    if (error.retryable) {
      message += ' (retryable)';
    }
  } else if (error instanceof Error) {
    message = `Error: ${error.message}`;
  } else {
    message = `Error: ${String(error)}`;
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({ error: message, details: errorInfo }, null, 2),
      },
    ],
    isError: true,
  };
}

/**
 * Format data as Markdown
 */
function formatAsMarkdown(data: unknown, entityType: string): string {
  if (isPaginatedResponse(data)) {
    return formatPaginatedAsMarkdown(data, entityType);
  }

  if (Array.isArray(data)) {
    return formatArrayAsMarkdown(data, entityType);
  }

  if (typeof data === 'object' && data !== null) {
    return formatObjectAsMarkdown(data as Record<string, unknown>, entityType);
  }

  return String(data);
}

/**
 * Type guard for paginated response
 */
function isPaginatedResponse(data: unknown): data is PaginatedResponse<unknown> {
  return (
    typeof data === 'object' &&
    data !== null &&
    'items' in data &&
    Array.isArray((data as PaginatedResponse<unknown>).items)
  );
}

/**
 * Format paginated response as Markdown
 */
function formatPaginatedAsMarkdown(data: PaginatedResponse<unknown>, entityType: string): string {
  const lines: string[] = [];

  lines.push(`## ${capitalize(entityType)}`);
  lines.push('');
  lines.push(`**Showing:** ${data.items.length}`);

  if (data.nextPageToken) {
    lines.push(`**More available:** Yes (pageToken: \`${data.nextPageToken}\`)`);
  }
  lines.push('');

  if (data.items.length === 0) {
    lines.push('_No items found._');
    return lines.join('\n');
  }

  // Format items based on entity type
  switch (entityType) {
    case 'documents':
      lines.push(formatDocumentsTable(data.items as FirestoreDocument[]));
      break;
    case 'users':
      lines.push(formatUsersTable(data.items as FirebaseUser[]));
      break;
    case 'objects':
      lines.push(formatStorageObjectsTable(data.items as StorageObject[]));
      break;
    default:
      lines.push(formatGenericTable(data.items));
  }

  return lines.join('\n');
}

/**
 * Format Firestore documents as Markdown table
 */
function formatDocumentsTable(documents: FirestoreDocument[]): string {
  const lines: string[] = [];
  lines.push('| Name | Created | Updated |');
  lines.push('|---|---|---|');

  for (const doc of documents) {
    const name = doc.name.split('/').pop() || doc.name;
    lines.push(`| ${name} | ${doc.createTime || '-'} | ${doc.updateTime || '-'} |`);
  }

  return lines.join('\n');
}

/**
 * Format Firebase users as Markdown table
 */
function formatUsersTable(users: FirebaseUser[]): string {
  const lines: string[] = [];
  lines.push('| UID | Email | Display Name | Disabled | Created |');
  lines.push('|---|---|---|---|---|');

  for (const user of users) {
    lines.push(
      `| ${user.localId} | ${user.email || '-'} | ${user.displayName || '-'} | ${user.disabled ? 'Yes' : 'No'} | ${user.createdAt || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format Storage objects as Markdown table
 */
function formatStorageObjectsTable(objects: StorageObject[]): string {
  const lines: string[] = [];
  lines.push('| Name | Size | Content Type | Updated |');
  lines.push('|---|---|---|---|');

  for (const obj of objects) {
    const sizeKB = Math.round(Number.parseInt(obj.size, 10) / 1024);
    lines.push(`| ${obj.name} | ${sizeKB} KB | ${obj.contentType || '-'} | ${obj.updated} |`);
  }

  return lines.join('\n');
}

/**
 * Format a generic array as Markdown table
 */
function formatGenericTable(items: unknown[]): string {
  if (items.length === 0) return '_No items_';

  const first = items[0] as Record<string, unknown>;
  const keys = Object.keys(first).slice(0, 5); // Limit columns

  const lines: string[] = [];
  lines.push(`| ${keys.join(' | ')} |`);
  lines.push(`|${keys.map(() => '---').join('|')}|`);

  for (const item of items) {
    const record = item as Record<string, unknown>;
    const values = keys.map((k) => String(record[k] ?? '-'));
    lines.push(`| ${values.join(' | ')} |`);
  }

  return lines.join('\n');
}

/**
 * Format an array as Markdown
 */
function formatArrayAsMarkdown(data: unknown[], entityType: string): string {
  switch (entityType) {
    case 'documents':
      return formatDocumentsTable(data as FirestoreDocument[]);
    case 'users':
      return formatUsersTable(data as FirebaseUser[]);
    case 'objects':
      return formatStorageObjectsTable(data as StorageObject[]);
    case 'collections':
      return formatCollectionsAsMarkdown(data as string[]);
    default:
      return formatGenericTable(data);
  }
}

/**
 * Format collection IDs as Markdown
 */
function formatCollectionsAsMarkdown(collections: string[]): string {
  const lines: string[] = [];
  lines.push('## Collections');
  lines.push('');

  if (collections.length === 0) {
    lines.push('_No collections found._');
    return lines.join('\n');
  }

  for (const collection of collections) {
    lines.push(`- \`${collection}\``);
  }

  return lines.join('\n');
}

/**
 * Format a single object as Markdown
 */
function formatObjectAsMarkdown(data: Record<string, unknown>, entityType: string): string {
  const lines: string[] = [];
  lines.push(`## ${capitalize(entityType.replace(/s$/, ''))}`);
  lines.push('');

  for (const [key, value] of Object.entries(data)) {
    if (value === null || value === undefined) continue;

    if (typeof value === 'object') {
      lines.push(`**${formatKey(key)}:**`);
      lines.push('```json');
      lines.push(JSON.stringify(value, null, 2));
      lines.push('```');
    } else {
      lines.push(`**${formatKey(key)}:** ${value}`);
    }
  }

  return lines.join('\n');
}

/**
 * Capitalize first letter
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Format a key for display (camelCase to Title Case)
 */
function formatKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

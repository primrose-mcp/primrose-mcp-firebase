/**
 * Pagination Utilities
 *
 * Helpers for handling pagination across Firebase APIs.
 */

import type { PaginatedResponse, PaginationParams } from '../types/entities.js';

/**
 * Default pagination settings
 */
export const PAGINATION_DEFAULTS = {
  pageSize: 20,
  maxPageSize: 100,
} as const;

/**
 * Normalize pagination parameters
 */
export function normalizePaginationParams(
  params?: PaginationParams,
  maxPageSize = PAGINATION_DEFAULTS.maxPageSize
): Required<Pick<PaginationParams, 'pageSize'>> & Omit<PaginationParams, 'pageSize'> {
  return {
    pageSize: Math.min(params?.pageSize || PAGINATION_DEFAULTS.pageSize, maxPageSize),
    pageToken: params?.pageToken,
  };
}

/**
 * Create an empty paginated response
 */
export function emptyPaginatedResponse<T>(): PaginatedResponse<T> {
  return {
    items: [],
  };
}

/**
 * Create a paginated response from an array
 */
export function createPaginatedResponse<T>(
  items: T[],
  nextPageToken?: string
): PaginatedResponse<T> {
  return {
    items,
    nextPageToken,
  };
}

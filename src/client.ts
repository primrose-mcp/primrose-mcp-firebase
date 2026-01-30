/**
 * Firebase API Client
 *
 * This file handles all HTTP communication with Firebase REST APIs.
 * Supports: Firestore, Auth, Realtime Database, Cloud Storage, FCM, and Remote Config.
 *
 * MULTI-TENANT: This client receives credentials per-request via TenantCredentials,
 * allowing a single server to serve multiple Firebase projects.
 */

import type {
  FCMMessage,
  FirebaseUser,
  FirebaseUserCreateInput,
  FirebaseUserUpdateInput,
  FirestoreDocument,
  FirestoreFilter,
  FirestoreIndex,
  FirestoreOrderBy,
  FirestoreValue,
  FirestoreWriteOperation,
  PaginationParams,
  RemoteConfigTemplate,
  RTDBQueryParams,
  StorageBucket,
  StorageObject,
} from './types/entities.js';
import type { TenantCredentials } from './types/env.js';
import { AuthenticationError, FirebaseApiError, RateLimitError } from './utils/errors.js';

// =============================================================================
// Configuration
// =============================================================================

const FIRESTORE_BASE_URL = 'https://firestore.googleapis.com/v1';
const AUTH_BASE_URL = 'https://identitytoolkit.googleapis.com/v1';
const STORAGE_BASE_URL = 'https://storage.googleapis.com/storage/v1';
const FCM_BASE_URL = 'https://fcm.googleapis.com/v1';
const REMOTE_CONFIG_BASE_URL = 'https://firebaseremoteconfig.googleapis.com/v1';

// =============================================================================
// Firebase Client Interface
// =============================================================================

export interface FirebaseClient {
  // Connection
  testConnection(): Promise<{ connected: boolean; message: string }>;

  // Firestore - Documents
  firestoreListDocuments(
    collectionPath: string,
    params?: PaginationParams
  ): Promise<{ documents: FirestoreDocument[]; nextPageToken?: string }>;
  firestoreGetDocument(documentPath: string): Promise<FirestoreDocument>;
  firestoreCreateDocument(
    collectionPath: string,
    fields: Record<string, unknown>,
    documentId?: string
  ): Promise<FirestoreDocument>;
  firestoreUpdateDocument(
    documentPath: string,
    fields: Record<string, unknown>,
    updateMask?: string[]
  ): Promise<FirestoreDocument>;
  firestoreDeleteDocument(documentPath: string): Promise<void>;

  // Firestore - Queries
  firestoreQuery(
    collectionPath: string,
    options?: {
      where?: FirestoreFilter[];
      orderBy?: FirestoreOrderBy[];
      limit?: number;
      offset?: number;
    }
  ): Promise<FirestoreDocument[]>;

  // Firestore - Batch & Transactions
  firestoreBatchGet(documentPaths: string[]): Promise<FirestoreDocument[]>;
  firestoreBatchWrite(writes: FirestoreWriteOperation[]): Promise<void>;
  firestoreBeginTransaction(): Promise<string>;
  firestoreCommitTransaction(
    transactionId: string,
    writes: FirestoreWriteOperation[]
  ): Promise<void>;
  firestoreRollbackTransaction(transactionId: string): Promise<void>;

  // Firestore - Collections
  firestoreListCollectionIds(documentPath?: string): Promise<string[]>;

  // Firestore - Indexes
  firestoreListIndexes(): Promise<FirestoreIndex[]>;
  firestoreCreateIndex(index: Omit<FirestoreIndex, 'name' | 'state'>): Promise<FirestoreIndex>;
  firestoreDeleteIndex(indexName: string): Promise<void>;

  // Auth - Users
  authListUsers(params?: {
    maxResults?: number;
    pageToken?: string;
  }): Promise<{ users: FirebaseUser[]; nextPageToken?: string }>;
  authGetUser(uid: string): Promise<FirebaseUser>;
  authGetUserByEmail(email: string): Promise<FirebaseUser>;
  authGetUserByPhoneNumber(phoneNumber: string): Promise<FirebaseUser>;
  authCreateUser(input: FirebaseUserCreateInput): Promise<FirebaseUser>;
  authUpdateUser(uid: string, input: FirebaseUserUpdateInput): Promise<FirebaseUser>;
  authDeleteUser(uid: string): Promise<void>;
  authDeleteUsers(uids: string[]): Promise<{ successCount: number; failureCount: number }>;

  // Auth - Email Actions
  authSendEmailVerification(email: string): Promise<void>;
  authSendPasswordReset(email: string): Promise<void>;

  // Auth - Custom Claims
  authSetCustomClaims(uid: string, claims: Record<string, unknown>): Promise<void>;

  // Realtime Database
  rtdbGet(path: string, params?: RTDBQueryParams): Promise<unknown>;
  rtdbSet(path: string, data: unknown): Promise<void>;
  rtdbUpdate(path: string, data: Record<string, unknown>): Promise<void>;
  rtdbPush(path: string, data: unknown): Promise<{ name: string }>;
  rtdbDelete(path: string): Promise<void>;

  // Cloud Storage
  storageListBuckets(): Promise<StorageBucket[]>;
  storageGetBucket(bucketName: string): Promise<StorageBucket>;
  storageListObjects(
    bucketName: string,
    params?: { prefix?: string; delimiter?: string; maxResults?: number; pageToken?: string }
  ): Promise<{ items: StorageObject[]; nextPageToken?: string; prefixes?: string[] }>;
  storageGetObject(bucketName: string, objectName: string): Promise<StorageObject>;
  storageDeleteObject(bucketName: string, objectName: string): Promise<void>;
  storageCopyObject(
    sourceBucket: string,
    sourceObject: string,
    destBucket: string,
    destObject: string
  ): Promise<StorageObject>;
  storageGetObjectMetadata(bucketName: string, objectName: string): Promise<StorageObject>;
  storageUpdateObjectMetadata(
    bucketName: string,
    objectName: string,
    metadata: Record<string, string>
  ): Promise<StorageObject>;

  // FCM
  fcmSend(message: FCMMessage): Promise<{ name: string }>;
  fcmSendToTopic(topic: string, notification: { title: string; body: string }, data?: Record<string, string>): Promise<{ name: string }>;
  fcmSendToToken(token: string, notification: { title: string; body: string }, data?: Record<string, string>): Promise<{ name: string }>;

  // Remote Config
  remoteConfigGet(): Promise<RemoteConfigTemplate>;
  remoteConfigUpdate(template: RemoteConfigTemplate, etag: string): Promise<RemoteConfigTemplate>;
  remoteConfigPublish(template: RemoteConfigTemplate, etag: string): Promise<RemoteConfigTemplate>;
  remoteConfigRollback(versionNumber: string): Promise<RemoteConfigTemplate>;
  remoteConfigListVersions(params?: { pageSize?: number; pageToken?: string }): Promise<{
    versions: Array<{ versionNumber: string; updateTime: string; updateUser?: { email: string } }>;
    nextPageToken?: string;
  }>;
}

// =============================================================================
// Firebase Client Implementation
// =============================================================================

class FirebaseClientImpl implements FirebaseClient {
  private credentials: TenantCredentials;

  constructor(credentials: TenantCredentials) {
    this.credentials = credentials;
  }

  // ===========================================================================
  // HTTP Request Helpers
  // ===========================================================================

  private getAuthHeaders(): Record<string, string> {
    if (!this.credentials.accessToken) {
      throw new AuthenticationError(
        'No access token provided. Include X-Firebase-Access-Token header.'
      );
    }
    return {
      Authorization: `Bearer ${this.credentials.accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  private async request<T>(
    baseUrl: string,
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${baseUrl}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...(options.headers as Record<string, string> || {}),
      },
    });

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      throw new RateLimitError(
        'Rate limit exceeded',
        retryAfter ? Number.parseInt(retryAfter, 10) : 60
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new AuthenticationError('Authentication failed. Check your access token.');
    }

    if (!response.ok) {
      const errorBody = await response.text();
      let message = `API error: ${response.status}`;
      try {
        const errorJson = JSON.parse(errorBody);
        message =
          errorJson.error?.message ||
          errorJson.message ||
          errorJson.error ||
          message;
      } catch {
        // Use default message
      }
      throw new FirebaseApiError(message, response.status);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }

  private firestoreRequest<T>(
    method: string,
    endpoint: string,
    options?: { body?: string }
  ): Promise<T> {
    return this.request<T>(FIRESTORE_BASE_URL, endpoint, {
      method,
      body: options?.body,
    });
  }

  private authRequest<T>(
    method: string,
    endpoint: string,
    options?: { body?: string }
  ): Promise<T> {
    return this.request<T>(AUTH_BASE_URL, endpoint, {
      method,
      body: options?.body,
    });
  }

  private rtdbRequest<T>(
    method: string,
    path: string,
    data?: unknown,
    queryParams?: Record<string, string>
  ): Promise<T> {
    const databaseUrl =
      this.credentials.databaseUrl ||
      `https://${this.credentials.projectId}-default-rtdb.firebaseio.com`;

    const params = new URLSearchParams(queryParams || {});
    const url = `${databaseUrl}/${path}.json?${params}`;

    return fetch(url, {
      method,
      headers: this.getAuthHeaders(),
      body: data !== undefined ? JSON.stringify(data) : undefined,
    }).then(async (response) => {
      if (!response.ok) {
        const errorBody = await response.text();
        throw new FirebaseApiError(`RTDB error: ${errorBody}`, response.status);
      }
      if (response.status === 204) return undefined as T;
      return response.json() as Promise<T>;
    });
  }

  private storageRequest<T>(
    method: string,
    endpoint: string,
    options?: { body?: string }
  ): Promise<T> {
    return this.request<T>(STORAGE_BASE_URL, endpoint, {
      method,
      body: options?.body,
    });
  }

  // ===========================================================================
  // Firestore Value Helpers
  // ===========================================================================

  private toFirestoreValue(value: unknown): FirestoreValue {
    if (value === null) return { nullValue: null };
    if (typeof value === 'boolean') return { booleanValue: value };
    if (typeof value === 'number') {
      if (Number.isInteger(value)) return { integerValue: String(value) };
      return { doubleValue: value };
    }
    if (typeof value === 'string') return { stringValue: value };
    if (value instanceof Date) return { timestampValue: value.toISOString() };
    if (Array.isArray(value)) {
      return { arrayValue: { values: value.map((v) => this.toFirestoreValue(v)) } };
    }
    if (typeof value === 'object') {
      const fields: Record<string, FirestoreValue> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        fields[k] = this.toFirestoreValue(v);
      }
      return { mapValue: { fields } };
    }
    return { stringValue: String(value) };
  }

  private toFirestoreFields(
    data: Record<string, unknown>
  ): Record<string, FirestoreValue> {
    const fields: Record<string, FirestoreValue> = {};
    for (const [key, value] of Object.entries(data)) {
      fields[key] = this.toFirestoreValue(value);
    }
    return fields;
  }

  private parseFirestoreValue(value: FirestoreValue): unknown {
    if ('nullValue' in value) return null;
    if ('booleanValue' in value) return value.booleanValue;
    if ('integerValue' in value) return Number.parseInt(value.integerValue, 10);
    if ('doubleValue' in value) return value.doubleValue;
    if ('timestampValue' in value) return value.timestampValue;
    if ('stringValue' in value) return value.stringValue;
    if ('bytesValue' in value) return value.bytesValue;
    if ('referenceValue' in value) return value.referenceValue;
    if ('geoPointValue' in value) return value.geoPointValue;
    if ('arrayValue' in value) {
      return value.arrayValue.values?.map((v) => this.parseFirestoreValue(v)) || [];
    }
    if ('mapValue' in value) {
      const result: Record<string, unknown> = {};
      if (value.mapValue.fields) {
        for (const [k, v] of Object.entries(value.mapValue.fields)) {
          result[k] = this.parseFirestoreValue(v);
        }
      }
      return result;
    }
    return null;
  }

  private parseFirestoreDocument(doc: FirestoreDocument): FirestoreDocument {
    return {
      name: doc.name,
      fields: doc.fields,
      createTime: doc.createTime,
      updateTime: doc.updateTime,
    };
  }

  // ===========================================================================
  // Connection
  // ===========================================================================

  async testConnection(): Promise<{ connected: boolean; message: string }> {
    try {
      await this.firestoreRequest(
        'GET',
        `/projects/${this.credentials.projectId}/databases/(default)/documents`
      );
      return {
        connected: true,
        message: `Connected to Firebase project: ${this.credentials.projectId}`,
      };
    } catch (error) {
      return {
        connected: false,
        message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  // ===========================================================================
  // Firestore - Documents
  // ===========================================================================

  async firestoreListDocuments(
    collectionPath: string,
    params?: PaginationParams
  ): Promise<{ documents: FirestoreDocument[]; nextPageToken?: string }> {
    const queryParams = new URLSearchParams();
    if (params?.pageSize) queryParams.set('pageSize', String(params.pageSize));
    if (params?.pageToken) queryParams.set('pageToken', params.pageToken);

    const data = await this.firestoreRequest<{
      documents?: FirestoreDocument[];
      nextPageToken?: string;
    }>(
      'GET',
      `/projects/${this.credentials.projectId}/databases/(default)/documents/${collectionPath}?${queryParams}`
    );

    return {
      documents: data.documents?.map((d) => this.parseFirestoreDocument(d)) || [],
      nextPageToken: data.nextPageToken,
    };
  }

  async firestoreGetDocument(documentPath: string): Promise<FirestoreDocument> {
    const data = await this.firestoreRequest<FirestoreDocument>(
      'GET',
      `/projects/${this.credentials.projectId}/databases/(default)/documents/${documentPath}`
    );
    return this.parseFirestoreDocument(data);
  }

  async firestoreCreateDocument(
    collectionPath: string,
    fields: Record<string, unknown>,
    documentId?: string
  ): Promise<FirestoreDocument> {
    const queryParams = documentId ? `?documentId=${documentId}` : '';
    const data = await this.firestoreRequest<FirestoreDocument>(
      'POST',
      `/projects/${this.credentials.projectId}/databases/(default)/documents/${collectionPath}${queryParams}`,
      { body: JSON.stringify({ fields: this.toFirestoreFields(fields) }) }
    );
    return this.parseFirestoreDocument(data);
  }

  async firestoreUpdateDocument(
    documentPath: string,
    fields: Record<string, unknown>,
    updateMask?: string[]
  ): Promise<FirestoreDocument> {
    const queryParams = updateMask
      ? `?${updateMask.map((f) => `updateMask.fieldPaths=${f}`).join('&')}`
      : '';
    const data = await this.firestoreRequest<FirestoreDocument>(
      'PATCH',
      `/projects/${this.credentials.projectId}/databases/(default)/documents/${documentPath}${queryParams}`,
      { body: JSON.stringify({ fields: this.toFirestoreFields(fields) }) }
    );
    return this.parseFirestoreDocument(data);
  }

  async firestoreDeleteDocument(documentPath: string): Promise<void> {
    await this.firestoreRequest(
      'DELETE',
      `/projects/${this.credentials.projectId}/databases/(default)/documents/${documentPath}`
    );
  }

  // ===========================================================================
  // Firestore - Queries
  // ===========================================================================

  async firestoreQuery(
    collectionPath: string,
    options?: {
      where?: FirestoreFilter[];
      orderBy?: FirestoreOrderBy[];
      limit?: number;
      offset?: number;
    }
  ): Promise<FirestoreDocument[]> {
    const collectionId = collectionPath.split('/').pop() || collectionPath;
    const parent = collectionPath.includes('/')
      ? collectionPath.split('/').slice(0, -1).join('/')
      : '';

    const structuredQuery: Record<string, unknown> = {
      from: [{ collectionId }],
    };

    if (options?.where && options.where.length > 0) {
      if (options.where.length === 1) {
        const w = options.where[0];
        structuredQuery.where = {
          fieldFilter: {
            field: { fieldPath: w.field },
            op: w.op,
            value: this.toFirestoreValue(w.value),
          },
        };
      } else {
        structuredQuery.where = {
          compositeFilter: {
            op: 'AND',
            filters: options.where.map((w) => ({
              fieldFilter: {
                field: { fieldPath: w.field },
                op: w.op,
                value: this.toFirestoreValue(w.value),
              },
            })),
          },
        };
      }
    }

    if (options?.orderBy) {
      structuredQuery.orderBy = options.orderBy.map((o) => ({
        field: { fieldPath: o.field },
        direction: o.direction,
      }));
    }

    if (options?.limit) structuredQuery.limit = options.limit;
    if (options?.offset) structuredQuery.offset = options.offset;

    const data = await this.firestoreRequest<Array<{ document?: FirestoreDocument }>>(
      'POST',
      `/projects/${this.credentials.projectId}/databases/(default)/documents${parent ? '/' + parent : ''}:runQuery`,
      { body: JSON.stringify({ structuredQuery }) }
    );

    return data
      .filter((r) => r.document)
      .map((r) => this.parseFirestoreDocument(r.document as FirestoreDocument));
  }

  // ===========================================================================
  // Firestore - Batch & Transactions
  // ===========================================================================

  async firestoreBatchGet(documentPaths: string[]): Promise<FirestoreDocument[]> {
    const data = await this.firestoreRequest<{ found?: Array<{ document: FirestoreDocument }> }>(
      'POST',
      `/projects/${this.credentials.projectId}/databases/(default)/documents:batchGet`,
      {
        body: JSON.stringify({
          documents: documentPaths.map(
            (p) =>
              `projects/${this.credentials.projectId}/databases/(default)/documents/${p}`
          ),
        }),
      }
    );

    return data.found?.map((f) => this.parseFirestoreDocument(f.document)) || [];
  }

  async firestoreBatchWrite(writes: FirestoreWriteOperation[]): Promise<void> {
    await this.firestoreRequest(
      'POST',
      `/projects/${this.credentials.projectId}/databases/(default)/documents:batchWrite`,
      { body: JSON.stringify({ writes }) }
    );
  }

  async firestoreBeginTransaction(): Promise<string> {
    const data = await this.firestoreRequest<{ transaction: string }>(
      'POST',
      `/projects/${this.credentials.projectId}/databases/(default)/documents:beginTransaction`,
      { body: JSON.stringify({}) }
    );
    return data.transaction;
  }

  async firestoreCommitTransaction(
    transactionId: string,
    writes: FirestoreWriteOperation[]
  ): Promise<void> {
    await this.firestoreRequest(
      'POST',
      `/projects/${this.credentials.projectId}/databases/(default)/documents:commit`,
      { body: JSON.stringify({ transaction: transactionId, writes }) }
    );
  }

  async firestoreRollbackTransaction(transactionId: string): Promise<void> {
    await this.firestoreRequest(
      'POST',
      `/projects/${this.credentials.projectId}/databases/(default)/documents:rollback`,
      { body: JSON.stringify({ transaction: transactionId }) }
    );
  }

  // ===========================================================================
  // Firestore - Collections
  // ===========================================================================

  async firestoreListCollectionIds(documentPath?: string): Promise<string[]> {
    const path = documentPath
      ? `/projects/${this.credentials.projectId}/databases/(default)/documents/${documentPath}:listCollectionIds`
      : `/projects/${this.credentials.projectId}/databases/(default)/documents:listCollectionIds`;

    const data = await this.firestoreRequest<{ collectionIds?: string[] }>(
      'POST',
      path,
      { body: JSON.stringify({}) }
    );
    return data.collectionIds || [];
  }

  // ===========================================================================
  // Firestore - Indexes
  // ===========================================================================

  async firestoreListIndexes(): Promise<FirestoreIndex[]> {
    const data = await this.firestoreRequest<{ indexes?: FirestoreIndex[] }>(
      'GET',
      `/projects/${this.credentials.projectId}/databases/(default)/collectionGroups/-/indexes`
    );
    return data.indexes || [];
  }

  async firestoreCreateIndex(
    index: Omit<FirestoreIndex, 'name' | 'state'>
  ): Promise<FirestoreIndex> {
    return await this.firestoreRequest<FirestoreIndex>(
      'POST',
      `/projects/${this.credentials.projectId}/databases/(default)/collectionGroups/-/indexes`,
      { body: JSON.stringify(index) }
    );
  }

  async firestoreDeleteIndex(indexName: string): Promise<void> {
    await this.firestoreRequest('DELETE', `/${indexName}`);
  }

  // ===========================================================================
  // Auth - Users
  // ===========================================================================

  async authListUsers(params?: {
    maxResults?: number;
    pageToken?: string;
  }): Promise<{ users: FirebaseUser[]; nextPageToken?: string }> {
    const data = await this.authRequest<{
      users?: FirebaseUser[];
      nextPageToken?: string;
    }>(
      'POST',
      `/projects/${this.credentials.projectId}/accounts:batchGet`,
      {
        body: JSON.stringify({
          maxResults: params?.maxResults || 1000,
          nextPageToken: params?.pageToken,
        }),
      }
    );

    return {
      users: data.users || [],
      nextPageToken: data.nextPageToken,
    };
  }

  async authGetUser(uid: string): Promise<FirebaseUser> {
    const data = await this.authRequest<{ users?: FirebaseUser[] }>(
      'POST',
      `/projects/${this.credentials.projectId}/accounts:lookup`,
      { body: JSON.stringify({ localId: [uid] }) }
    );

    if (!data.users || data.users.length === 0) {
      throw new FirebaseApiError(`User not found: ${uid}`, 404);
    }
    return data.users[0];
  }

  async authGetUserByEmail(email: string): Promise<FirebaseUser> {
    const data = await this.authRequest<{ users?: FirebaseUser[] }>(
      'POST',
      `/projects/${this.credentials.projectId}/accounts:lookup`,
      { body: JSON.stringify({ email: [email] }) }
    );

    if (!data.users || data.users.length === 0) {
      throw new FirebaseApiError(`User not found with email: ${email}`, 404);
    }
    return data.users[0];
  }

  async authGetUserByPhoneNumber(phoneNumber: string): Promise<FirebaseUser> {
    const data = await this.authRequest<{ users?: FirebaseUser[] }>(
      'POST',
      `/projects/${this.credentials.projectId}/accounts:lookup`,
      { body: JSON.stringify({ phoneNumber: [phoneNumber] }) }
    );

    if (!data.users || data.users.length === 0) {
      throw new FirebaseApiError(
        `User not found with phone: ${phoneNumber}`,
        404
      );
    }
    return data.users[0];
  }

  async authCreateUser(input: FirebaseUserCreateInput): Promise<FirebaseUser> {
    const data = await this.authRequest<FirebaseUser>(
      'POST',
      `/projects/${this.credentials.projectId}/accounts`,
      { body: JSON.stringify(input) }
    );
    return data;
  }

  async authUpdateUser(
    uid: string,
    input: FirebaseUserUpdateInput
  ): Promise<FirebaseUser> {
    const data = await this.authRequest<FirebaseUser>(
      'POST',
      `/projects/${this.credentials.projectId}/accounts:update`,
      { body: JSON.stringify({ localId: uid, ...input }) }
    );
    return data;
  }

  async authDeleteUser(uid: string): Promise<void> {
    await this.authRequest(
      'POST',
      `/projects/${this.credentials.projectId}/accounts:delete`,
      { body: JSON.stringify({ localId: uid }) }
    );
  }

  async authDeleteUsers(
    uids: string[]
  ): Promise<{ successCount: number; failureCount: number }> {
    const data = await this.authRequest<{
      errors?: Array<{ index: number; message: string }>;
    }>(
      'POST',
      `/projects/${this.credentials.projectId}/accounts:batchDelete`,
      { body: JSON.stringify({ localIds: uids }) }
    );

    const failureCount = data.errors?.length || 0;
    return {
      successCount: uids.length - failureCount,
      failureCount,
    };
  }

  // ===========================================================================
  // Auth - Email Actions
  // ===========================================================================

  async authSendEmailVerification(email: string): Promise<void> {
    await this.authRequest(
      'POST',
      `/projects/${this.credentials.projectId}/accounts:sendOobCode`,
      { body: JSON.stringify({ requestType: 'VERIFY_EMAIL', email }) }
    );
  }

  async authSendPasswordReset(email: string): Promise<void> {
    await this.authRequest(
      'POST',
      `/projects/${this.credentials.projectId}/accounts:sendOobCode`,
      { body: JSON.stringify({ requestType: 'PASSWORD_RESET', email }) }
    );
  }

  // ===========================================================================
  // Auth - Custom Claims
  // ===========================================================================

  async authSetCustomClaims(
    uid: string,
    claims: Record<string, unknown>
  ): Promise<void> {
    await this.authRequest(
      'POST',
      `/projects/${this.credentials.projectId}/accounts:update`,
      {
        body: JSON.stringify({
          localId: uid,
          customAttributes: JSON.stringify(claims),
        }),
      }
    );
  }

  // ===========================================================================
  // Realtime Database
  // ===========================================================================

  async rtdbGet(path: string, params?: RTDBQueryParams): Promise<unknown> {
    const queryParams: Record<string, string> = {};
    if (params?.orderBy) queryParams.orderBy = `"${params.orderBy}"`;
    if (params?.limitToFirst)
      queryParams.limitToFirst = String(params.limitToFirst);
    if (params?.limitToLast)
      queryParams.limitToLast = String(params.limitToLast);
    if (params?.startAt !== undefined)
      queryParams.startAt = JSON.stringify(params.startAt);
    if (params?.endAt !== undefined)
      queryParams.endAt = JSON.stringify(params.endAt);
    if (params?.equalTo !== undefined)
      queryParams.equalTo = JSON.stringify(params.equalTo);
    if (params?.shallow) queryParams.shallow = 'true';

    return this.rtdbRequest('GET', path, undefined, queryParams);
  }

  async rtdbSet(path: string, data: unknown): Promise<void> {
    await this.rtdbRequest('PUT', path, data);
  }

  async rtdbUpdate(path: string, data: Record<string, unknown>): Promise<void> {
    await this.rtdbRequest('PATCH', path, data);
  }

  async rtdbPush(path: string, data: unknown): Promise<{ name: string }> {
    return this.rtdbRequest<{ name: string }>('POST', path, data);
  }

  async rtdbDelete(path: string): Promise<void> {
    await this.rtdbRequest('DELETE', path);
  }

  // ===========================================================================
  // Cloud Storage
  // ===========================================================================

  async storageListBuckets(): Promise<StorageBucket[]> {
    const data = await this.storageRequest<{ items?: StorageBucket[] }>(
      'GET',
      `/b?project=${this.credentials.projectId}`
    );
    return data.items || [];
  }

  async storageGetBucket(bucketName: string): Promise<StorageBucket> {
    return this.storageRequest<StorageBucket>('GET', `/b/${bucketName}`);
  }

  async storageListObjects(
    bucketName: string,
    params?: {
      prefix?: string;
      delimiter?: string;
      maxResults?: number;
      pageToken?: string;
    }
  ): Promise<{
    items: StorageObject[];
    nextPageToken?: string;
    prefixes?: string[];
  }> {
    const queryParams = new URLSearchParams();
    if (params?.prefix) queryParams.set('prefix', params.prefix);
    if (params?.delimiter) queryParams.set('delimiter', params.delimiter);
    if (params?.maxResults)
      queryParams.set('maxResults', String(params.maxResults));
    if (params?.pageToken) queryParams.set('pageToken', params.pageToken);

    const data = await this.storageRequest<{
      items?: StorageObject[];
      nextPageToken?: string;
      prefixes?: string[];
    }>('GET', `/b/${bucketName}/o?${queryParams}`);

    return {
      items: data.items || [],
      nextPageToken: data.nextPageToken,
      prefixes: data.prefixes,
    };
  }

  async storageGetObject(
    bucketName: string,
    objectName: string
  ): Promise<StorageObject> {
    const encodedName = encodeURIComponent(objectName);
    return this.storageRequest<StorageObject>(
      'GET',
      `/b/${bucketName}/o/${encodedName}`
    );
  }

  async storageDeleteObject(
    bucketName: string,
    objectName: string
  ): Promise<void> {
    const encodedName = encodeURIComponent(objectName);
    await this.storageRequest('DELETE', `/b/${bucketName}/o/${encodedName}`);
  }

  async storageCopyObject(
    sourceBucket: string,
    sourceObject: string,
    destBucket: string,
    destObject: string
  ): Promise<StorageObject> {
    const encodedSource = encodeURIComponent(sourceObject);
    const encodedDest = encodeURIComponent(destObject);
    return this.storageRequest<StorageObject>(
      'POST',
      `/b/${sourceBucket}/o/${encodedSource}/copyTo/b/${destBucket}/o/${encodedDest}`
    );
  }

  async storageGetObjectMetadata(
    bucketName: string,
    objectName: string
  ): Promise<StorageObject> {
    const encodedName = encodeURIComponent(objectName);
    return this.storageRequest<StorageObject>(
      'GET',
      `/b/${bucketName}/o/${encodedName}`
    );
  }

  async storageUpdateObjectMetadata(
    bucketName: string,
    objectName: string,
    metadata: Record<string, string>
  ): Promise<StorageObject> {
    const encodedName = encodeURIComponent(objectName);
    return this.storageRequest<StorageObject>(
      'PATCH',
      `/b/${bucketName}/o/${encodedName}`,
      { body: JSON.stringify({ metadata }) }
    );
  }

  // ===========================================================================
  // FCM
  // ===========================================================================

  async fcmSend(message: FCMMessage): Promise<{ name: string }> {
    return this.request<{ name: string }>(
      FCM_BASE_URL,
      `/projects/${this.credentials.projectId}/messages:send`,
      {
        method: 'POST',
        body: JSON.stringify({ message }),
      }
    );
  }

  async fcmSendToTopic(
    topic: string,
    notification: { title: string; body: string },
    data?: Record<string, string>
  ): Promise<{ name: string }> {
    return this.fcmSend({
      topic,
      notification,
      data,
    });
  }

  async fcmSendToToken(
    token: string,
    notification: { title: string; body: string },
    data?: Record<string, string>
  ): Promise<{ name: string }> {
    return this.fcmSend({
      token,
      notification,
      data,
    });
  }

  // ===========================================================================
  // Remote Config
  // ===========================================================================

  async remoteConfigGet(): Promise<RemoteConfigTemplate> {
    return this.request<RemoteConfigTemplate>(
      REMOTE_CONFIG_BASE_URL,
      `/projects/${this.credentials.projectId}/remoteConfig`,
      { method: 'GET' }
    );
  }

  async remoteConfigUpdate(
    template: RemoteConfigTemplate,
    etag: string
  ): Promise<RemoteConfigTemplate> {
    return this.request<RemoteConfigTemplate>(
      REMOTE_CONFIG_BASE_URL,
      `/projects/${this.credentials.projectId}/remoteConfig`,
      {
        method: 'PUT',
        headers: { 'If-Match': etag },
        body: JSON.stringify(template),
      }
    );
  }

  async remoteConfigPublish(
    template: RemoteConfigTemplate,
    etag: string
  ): Promise<RemoteConfigTemplate> {
    return this.remoteConfigUpdate(template, etag);
  }

  async remoteConfigRollback(
    versionNumber: string
  ): Promise<RemoteConfigTemplate> {
    return this.request<RemoteConfigTemplate>(
      REMOTE_CONFIG_BASE_URL,
      `/projects/${this.credentials.projectId}/remoteConfig:rollback`,
      {
        method: 'POST',
        body: JSON.stringify({ versionNumber }),
      }
    );
  }

  async remoteConfigListVersions(params?: {
    pageSize?: number;
    pageToken?: string;
  }): Promise<{
    versions: Array<{
      versionNumber: string;
      updateTime: string;
      updateUser?: { email: string };
    }>;
    nextPageToken?: string;
  }> {
    const queryParams = new URLSearchParams();
    if (params?.pageSize) queryParams.set('pageSize', String(params.pageSize));
    if (params?.pageToken) queryParams.set('pageToken', params.pageToken);

    return this.request<{
      versions: Array<{
        versionNumber: string;
        updateTime: string;
        updateUser?: { email: string };
      }>;
      nextPageToken?: string;
    }>(
      REMOTE_CONFIG_BASE_URL,
      `/projects/${this.credentials.projectId}/remoteConfig:listVersions?${queryParams}`,
      { method: 'GET' }
    );
  }
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a Firebase client instance with tenant-specific credentials.
 *
 * @param credentials - Tenant credentials parsed from request headers
 */
export function createFirebaseClient(
  credentials: TenantCredentials
): FirebaseClient {
  return new FirebaseClientImpl(credentials);
}

/**
 * Firebase Entity Types
 *
 * Type definitions for Firebase REST API entities.
 */

// =============================================================================
// Pagination
// =============================================================================

export interface PaginationParams {
  /** Number of items to return */
  pageSize?: number;
  /** Page token for pagination */
  pageToken?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  nextPageToken?: string;
}

// =============================================================================
// Firestore Types
// =============================================================================

/** Firestore value types - values are wrapped in type objects */
export type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { stringValue: string }
  | { bytesValue: string }
  | { referenceValue: string }
  | { geoPointValue: { latitude: number; longitude: number } }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

/** Firestore document */
export interface FirestoreDocument {
  name: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

/** Firestore query filter operators */
export type FirestoreFilterOperator =
  | 'LESS_THAN'
  | 'LESS_THAN_OR_EQUAL'
  | 'GREATER_THAN'
  | 'GREATER_THAN_OR_EQUAL'
  | 'EQUAL'
  | 'NOT_EQUAL'
  | 'ARRAY_CONTAINS'
  | 'ARRAY_CONTAINS_ANY'
  | 'IN'
  | 'NOT_IN';

/** Firestore query filter */
export interface FirestoreFilter {
  field: string;
  op: FirestoreFilterOperator;
  value: unknown;
}

/** Firestore query order by */
export interface FirestoreOrderBy {
  field: string;
  direction: 'ASCENDING' | 'DESCENDING';
}

/** Firestore structured query */
export interface FirestoreQuery {
  collectionId: string;
  where?: FirestoreFilter[];
  orderBy?: FirestoreOrderBy[];
  limit?: number;
  offset?: number;
  startAt?: unknown[];
  endAt?: unknown[];
}

/** Firestore batch write operation */
export interface FirestoreWriteOperation {
  update?: {
    name: string;
    fields: Record<string, FirestoreValue>;
  };
  delete?: string;
  transform?: {
    document: string;
    fieldTransforms: Array<{
      fieldPath: string;
      setToServerValue?: 'REQUEST_TIME';
      increment?: FirestoreValue;
      maximum?: FirestoreValue;
      minimum?: FirestoreValue;
      appendMissingElements?: { values: FirestoreValue[] };
      removeAllFromArray?: { values: FirestoreValue[] };
    }>;
  };
}

/** Firestore index */
export interface FirestoreIndex {
  name?: string;
  queryScope: 'QUERY_SCOPE_UNSPECIFIED' | 'COLLECTION' | 'COLLECTION_GROUP';
  fields: Array<{
    fieldPath: string;
    order?: 'ASCENDING' | 'DESCENDING';
    arrayConfig?: 'CONTAINS';
  }>;
  state?: 'STATE_UNSPECIFIED' | 'CREATING' | 'READY' | 'NEEDS_REPAIR';
}

// =============================================================================
// Firebase Auth Types
// =============================================================================

/** Firebase Auth user */
export interface FirebaseUser {
  localId: string;
  email?: string;
  emailVerified?: boolean;
  displayName?: string;
  photoUrl?: string;
  phoneNumber?: string;
  disabled?: boolean;
  createdAt?: string;
  lastLoginAt?: string;
  lastRefreshAt?: string;
  customAttributes?: string;
  providerUserInfo?: Array<{
    providerId: string;
    displayName?: string;
    photoUrl?: string;
    federatedId?: string;
    email?: string;
    rawId?: string;
    phoneNumber?: string;
  }>;
  passwordHash?: string;
  passwordUpdatedAt?: number;
  validSince?: string;
  tenantId?: string;
  mfaInfo?: Array<{
    mfaEnrollmentId: string;
    displayName?: string;
    enrolledAt?: string;
    phoneInfo?: string;
    totpInfo?: object;
  }>;
}

/** Firebase Auth user create input */
export interface FirebaseUserCreateInput {
  email?: string;
  emailVerified?: boolean;
  phoneNumber?: string;
  password?: string;
  displayName?: string;
  photoUrl?: string;
  disabled?: boolean;
}

/** Firebase Auth user update input */
export interface FirebaseUserUpdateInput {
  email?: string;
  emailVerified?: boolean;
  phoneNumber?: string;
  password?: string;
  displayName?: string;
  photoUrl?: string;
  disabled?: boolean;
  deleteAttribute?: Array<'DISPLAY_NAME' | 'PHOTO_URL'>;
  deleteProvider?: string[];
  customAttributes?: string;
}

// =============================================================================
// Realtime Database Types
// =============================================================================

/** Realtime Database query parameters */
export interface RTDBQueryParams {
  orderBy?: string;
  limitToFirst?: number;
  limitToLast?: number;
  startAt?: string | number | boolean;
  endAt?: string | number | boolean;
  equalTo?: string | number | boolean;
  shallow?: boolean;
}

// =============================================================================
// Cloud Storage Types
// =============================================================================

/** Storage object metadata */
export interface StorageObject {
  kind: string;
  id: string;
  selfLink: string;
  name: string;
  bucket: string;
  generation: string;
  metageneration: string;
  contentType?: string;
  timeCreated: string;
  updated: string;
  storageClass: string;
  size: string;
  md5Hash?: string;
  mediaLink?: string;
  crc32c?: string;
  etag: string;
  metadata?: Record<string, string>;
}

/** Storage bucket metadata */
export interface StorageBucket {
  kind: string;
  id: string;
  selfLink: string;
  name: string;
  projectNumber: string;
  metageneration: string;
  location: string;
  storageClass: string;
  etag: string;
  timeCreated: string;
  updated: string;
  locationType: string;
}

// =============================================================================
// FCM Types
// =============================================================================

/** FCM notification payload */
export interface FCMNotification {
  title?: string;
  body?: string;
  image?: string;
}

/** FCM Android config */
export interface FCMAndroidConfig {
  collapseKey?: string;
  priority?: 'normal' | 'high';
  ttl?: string;
  restrictedPackageName?: string;
  data?: Record<string, string>;
  notification?: {
    title?: string;
    body?: string;
    icon?: string;
    color?: string;
    sound?: string;
    tag?: string;
    clickAction?: string;
    bodyLocKey?: string;
    bodyLocArgs?: string[];
    titleLocKey?: string;
    titleLocArgs?: string[];
    channelId?: string;
    ticker?: string;
    sticky?: boolean;
    eventTime?: string;
    localOnly?: boolean;
    notificationPriority?: 'PRIORITY_UNSPECIFIED' | 'PRIORITY_MIN' | 'PRIORITY_LOW' | 'PRIORITY_DEFAULT' | 'PRIORITY_HIGH' | 'PRIORITY_MAX';
    defaultSound?: boolean;
    defaultVibrateTimings?: boolean;
    defaultLightSettings?: boolean;
    vibrateTimings?: string[];
    visibility?: 'VISIBILITY_UNSPECIFIED' | 'PRIVATE' | 'PUBLIC' | 'SECRET';
    notificationCount?: number;
    image?: string;
  };
  fcmOptions?: {
    analyticsLabel?: string;
  };
}

/** FCM APNs config */
export interface FCMApnsConfig {
  headers?: Record<string, string>;
  payload?: {
    aps?: {
      alert?: string | {
        title?: string;
        subtitle?: string;
        body?: string;
        'launch-image'?: string;
        'title-loc-key'?: string;
        'title-loc-args'?: string[];
        'subtitle-loc-key'?: string;
        'subtitle-loc-args'?: string[];
        'loc-key'?: string;
        'loc-args'?: string[];
      };
      badge?: number;
      sound?: string | {
        critical?: number;
        name?: string;
        volume?: number;
      };
      'thread-id'?: string;
      category?: string;
      'content-available'?: number;
      'mutable-content'?: number;
      'target-content-id'?: string;
      'interruption-level'?: 'passive' | 'active' | 'time-sensitive' | 'critical';
      'relevance-score'?: number;
      'filter-criteria'?: string;
    };
    [key: string]: unknown;
  };
  fcmOptions?: {
    analyticsLabel?: string;
    image?: string;
  };
}

/** FCM WebPush config */
export interface FCMWebPushConfig {
  headers?: Record<string, string>;
  data?: Record<string, string>;
  notification?: {
    title?: string;
    body?: string;
    icon?: string;
    badge?: string;
    image?: string;
    lang?: string;
    tag?: string;
    dir?: 'auto' | 'ltr' | 'rtl';
    renotify?: boolean;
    requireInteraction?: boolean;
    silent?: boolean;
    timestamp?: number;
    vibrate?: number[];
    actions?: Array<{
      action: string;
      title: string;
      icon?: string;
    }>;
  };
  fcmOptions?: {
    link?: string;
    analyticsLabel?: string;
  };
}

/** FCM message */
export interface FCMMessage {
  name?: string;
  data?: Record<string, string>;
  notification?: FCMNotification;
  android?: FCMAndroidConfig;
  webpush?: FCMWebPushConfig;
  apns?: FCMApnsConfig;
  fcmOptions?: {
    analyticsLabel?: string;
  };
  token?: string;
  topic?: string;
  condition?: string;
}

// =============================================================================
// Remote Config Types
// =============================================================================

/** Remote Config parameter */
export interface RemoteConfigParameter {
  defaultValue?: {
    value?: string;
    useInAppDefault?: boolean;
  };
  conditionalValues?: Record<string, {
    value?: string;
    useInAppDefault?: boolean;
  }>;
  description?: string;
  valueType?: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON';
}

/** Remote Config parameter group */
export interface RemoteConfigParameterGroup {
  description?: string;
  parameters?: Record<string, RemoteConfigParameter>;
}

/** Remote Config condition */
export interface RemoteConfigCondition {
  name: string;
  expression: string;
  tagColor?: 'CONDITION_DISPLAY_COLOR_UNSPECIFIED' | 'BLUE' | 'BROWN' | 'CYAN' | 'DEEP_ORANGE' | 'GREEN' | 'INDIGO' | 'LIME' | 'ORANGE' | 'PINK' | 'PURPLE' | 'TEAL';
}

/** Remote Config template */
export interface RemoteConfigTemplate {
  conditions?: RemoteConfigCondition[];
  parameters?: Record<string, RemoteConfigParameter>;
  parameterGroups?: Record<string, RemoteConfigParameterGroup>;
  version?: {
    versionNumber?: string;
    updateTime?: string;
    updateUser?: {
      email?: string;
    };
    updateOrigin?: 'REMOTE_CONFIG_UPDATE_ORIGIN_UNSPECIFIED' | 'CONSOLE' | 'REST_API' | 'ADMIN_SDK_NODE';
    updateType?: 'REMOTE_CONFIG_UPDATE_TYPE_UNSPECIFIED' | 'INCREMENTAL_UPDATE' | 'FORCED_UPDATE' | 'ROLLBACK';
    rollbackSource?: string;
    description?: string;
  };
  etag?: string;
}

// =============================================================================
// Response Format
// =============================================================================

export type ResponseFormat = 'json' | 'markdown';

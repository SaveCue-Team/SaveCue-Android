import type { Source, Status } from '../domain/types';

// Supporting types
export type SaveEntry = 'share' | 'manual';

export type SaveFailureReason =
  | 'invalid_url'
  | 'no_url'
  | 'error';

export type MetadataFailureCode =
  | number
  | 'timeout'
  | 'network'
  | 'unknown';

export type StatusEntry = 'card' | 'detail';

export type ContentOpenedIn =
  | 'app'
  | 'browser'
  | 'failed';

// Analytics Event Contract
export type AnalyticsEventMap = {
  // Quick Saving
  share_received: {
    source: Source;
  };

  save_success: {
    source: Source;
    entry: SaveEntry;
    has_alias: boolean;
    tag_count: number;
  };

  save_failed: {
    entry: SaveEntry;
    reason: SaveFailureReason;
  };

  // Technical Reliability
  metadata_failed: {
    source: Source;
    code: MetadataFailureCode;
  };

  // Search
  bookmark_search: {
    has_query: boolean;
    has_filter: boolean;
    result_count: number;
  };

  search_result_opened: {
    time_to_open_ms: number;
  };

  // Bookmark Management
  status_changed: {
    from: Status;
    to: Status;
    entry: StatusEntry;
  };

  content_opened: {
    source: Source;
    opened_in: ContentOpenedIn;
  };

  // Reminder
  reminder_set: Record<string, never>;

  reminder_opened: Record<string, never>;

  notification_permission: {
    granted: boolean;
  };
};

export type AnalyticsEventName = keyof AnalyticsEventMap;

export type AnalyticsEventParams<T extends AnalyticsEventName> =
  AnalyticsEventMap[T];
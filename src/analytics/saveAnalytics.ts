import {
    InvalidUrlError,
    NoUrlInShareError,
} from '../domain/errors';

import type { Bookmark } from '../domain/types';

import type {
    SaveEntry,
    SaveFailureReason,
} from './events';

import { trackEvent } from './analyticsService';

/**
 * Track a successfully persisted bookmark.
 */
export function trackSaveSuccess(
  bookmark: Pick<Bookmark, 'source' | 'alias' | 'tags'>,
  entry: SaveEntry,
): void {
  void trackEvent('save_success', {
    source: bookmark.source,
    entry,
    has_alias: Boolean(bookmark.alias?.trim()),
    tag_count: bookmark.tags.length,
  });
}

/**
 * Convert application errors to safe analytics codes.
 */
export function getSaveFailureReason(
  error: unknown,
): SaveFailureReason {
  if (error instanceof InvalidUrlError) {
    return 'invalid_url';
  }

  if (error instanceof NoUrlInShareError) {
    return 'no_url';
  }

  return 'error';
}

/**
 * Track a failed bookmark save.
 */
export function trackSaveFailure(
  error: unknown,
  entry: SaveEntry,
): void {
  void trackEvent('save_failed', {
    entry,
    reason: getSaveFailureReason(error),
  });
}
import { trackEvent } from './analyticsService';

/**
 * Track a completed user-initiated search.
 * Never send the actual search query.
 */
export function trackSearch(
  query: string,
  hasFilter: boolean,
  resultCount: number,
): void {
  if (
    !Number.isInteger(resultCount) ||
    resultCount < 0
  ) {
    return;
  }

  void trackEvent('search', {
    has_query: query.trim().length > 0,
    has_filter: hasFilter,
    result_count: resultCount,
  });
}

/**
 * Track elapsed time between starting a search
 * and selecting a result.
 */
export function trackSearchResultOpened(
  startedAt: number,
  openedAt: number = Date.now(),
): void {
  const elapsed = openedAt - startedAt;

  if (!Number.isFinite(elapsed) || elapsed < 0) {
    return;
  }

  void trackEvent('search_result_opened', {
    time_to_open_ms: Math.round(elapsed),
  });
}
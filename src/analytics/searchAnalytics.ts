import { trackEvent } from './analyticsService';

export function trackSearch(
  query: string,
  hasFilter: boolean,
  resultCount: number,
): void {
  if (!Number.isInteger(resultCount) || resultCount < 0) {
    return;
  }

  void trackEvent('bookmark_search', {
    has_query: query.trim().length > 0,
    has_filter: hasFilter,
    result_count: resultCount,
  });
}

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
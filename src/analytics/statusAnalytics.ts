import type { Status } from '../domain/types';
import type { StatusEntry } from './events';

import { trackEvent } from './analyticsService';

/**
 * Track an actual bookmark status transition.
 */
export function trackStatusChanged(
  from: Status,
  to: Status,
  entry: StatusEntry,
): void {
  // Ignore actions that do not change status.
  if (from === to) return;

  void trackEvent('status_changed', {
    from,
    to,
    entry,
  });
}
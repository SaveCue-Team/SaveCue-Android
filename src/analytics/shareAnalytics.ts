import { detectSource } from '../domain/sourceDetector';
import type { ShareResult } from '../share/shareHandler';
import { trackEvent } from './analyticsService';

/**
 * Track the result of receiving an Android Share Intent.
 *
 * Receiving a share does not mean a bookmark
 * has been successfully saved.
 */
export function trackShareResult(
  result: ShareResult,
): void {
  if (result.ok) {
    void trackEvent('share_received', {
      source: detectSource(result.url),
    });

    return;
  }

  void trackEvent('save_failed', {
    entry: 'share',
    reason: result.reason,
  });
}
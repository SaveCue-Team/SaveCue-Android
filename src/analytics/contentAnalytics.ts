import type { Source } from '../domain/types';
import type { OpenedIn } from '../linking/openContent';
import { trackEvent } from './analyticsService';

type ContentOpener = (
  bookmark: {
    url: string;
    source: Source;
  },
) => Promise<OpenedIn>;

/**
 * Track the final result of opening saved content.
 * Never send bookmark URLs to Firebase.
 */
export function withContentMonitoring(
  opener: ContentOpener,
): ContentOpener {
  return async (bookmark) => {
    const openedIn = await opener(bookmark);

    void trackEvent('content_opened', {
      source: bookmark.source,
      opened_in: openedIn,
    });

    return openedIn;
  };
}
import {
    getAnalytics,
    logEvent,
} from '@react-native-firebase/analytics';

import type {
    AnalyticsEventName,
    AnalyticsEventParams,
} from './events';

type FirebaseEventParams = Record<
  string,
  string | number
>;

/**
 * Normalize event parameters for Firebase Analytics.
 */
function normalizeParams(
  params: object,
): FirebaseEventParams {
  const normalized: FirebaseEventParams = {};

  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'boolean') {
      normalized[key] = value ? 1 : 0;
    } else if (typeof value === 'string') {
      normalized[key] = value;
    } else if (
      typeof value === 'number' &&
      Number.isFinite(value)
    ) {
      normalized[key] = value;
    }
  }

  return normalized;
}

/**
 * Track a typed analytics event.
 *
 * Monitoring failures must not interrupt
 * application functionality.
 */
export async function trackEvent<
  T extends AnalyticsEventName
>(
  event: T,
  params: AnalyticsEventParams<T>,
): Promise<void> {
  try {
    await logEvent(
      getAnalytics(),
      event,
      normalizeParams(params),
    );
  } catch {
    if (__DEV__) {
      console.warn(
        `[Analytics] Failed to track: ${event}`,
      );
    }
  }
}
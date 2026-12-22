import {
    getCrashlytics,
    recordError,
} from '@react-native-firebase/crashlytics';

export type ErrorContext =
  | 'metadata'
  | 'bookmark'
  | 'database'
  | 'share'
  | 'reminder'
  | 'navigation'
  | 'unknown';

export type ErrorCode =
  | 'network'
  | 'timeout'
  | 'invalid_response'
  | 'operation_failed'
  | 'unknown';

/**
 * Report a sanitized non-fatal error.
 * Never send URLs, bookmark content or raw API responses.
 */
export async function reportError(
  context: ErrorContext,
  code: ErrorCode = 'unknown',
): Promise<void> {
  try {
    const error = new Error(`${context}:${code}`);

    error.name = 'SaveCueMonitoringError';

    recordError(getCrashlytics(), error);
  } catch {
    if (__DEV__) {
      console.warn(
        `[Crashlytics] Failed to report: ${context}`,
      );
    }
  }
}
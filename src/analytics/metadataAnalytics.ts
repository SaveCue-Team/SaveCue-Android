import type { MetadataFetcher } from '../api/metadataApi';
import { MetadataFetchError } from '../domain/errors';
import { detectSource } from '../domain/sourceDetector';

import { trackEvent } from './analyticsService';
import { reportError } from './crashReporter';

import type { MetadataFailureCode } from './events';

/**
 * Extract a safe metadata failure code.
 */
export function getMetadataFailureCode(
  error: unknown,
): MetadataFailureCode {
  if (error instanceof MetadataFetchError) {
    return error.code;
  }

  return 'unknown';
}

/**
 * Wrap a metadata fetcher with monitoring.
 * Preserve its original result and error behavior.
 */
export function withMetadataMonitoring(
  fetcher: MetadataFetcher,
): MetadataFetcher {
  return async (url) => {
    try {
      return await fetcher(url);
    } catch (error) {
      const code = getMetadataFailureCode(error);

      void trackEvent('metadata_failed', {
        source: detectSource(url),
        code,
      });

      // Report unexpected failures to Crashlytics.
      if (code === 'unknown') {
        void reportError('metadata', 'unknown');
      } else if (
        typeof code === 'number' &&
        code >= 500
      ) {
        void reportError(
          'metadata',
          'operation_failed',
        );
      }

      // Preserve the original error for Repository.
      throw error;
    }
  };
}
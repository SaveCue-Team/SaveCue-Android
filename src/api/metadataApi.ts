import { withMetadataMonitoring } from '../analytics/metadataAnalytics';
import { MetadataFetchError } from '../domain/errors';
import { detectSource } from '../domain/sourceDetector';
import type { MetadataResult, Source } from '../domain/types';

/** Base URL of SaveCueAPI (owner D), e.g. https://savecue-api.onrender.com. Empty = use the mock. */
export const METADATA_BASE_URL = (process.env.EXPO_PUBLIC_METADATA_URL ?? '').replace(/\/+$/, '');
export const METADATA_TIMEOUT_MS = 10_000; // T-06

const SOURCES: readonly Source[] = ['youtube', 'tiktok', 'facebook', 'web'];

export type MetadataFetcher = (url: string) => Promise<MetadataResult>;

export interface HttpFetcherOptions {
  baseUrl: string;
  timeoutMs?: number;
  /** Injected for tests; defaults to the global fetch. */
  fetchImpl?: typeof fetch;
}

/**
 * POST {baseUrl}/metadata { url } (decisions.md section 6) with an AbortController timeout (T-06).
 * Throws MetadataFetchError(status | 'timeout' | 'network') for anything but a usable 200.
 */
export function createHttpMetadataFetcher(opts: HttpFetcherOptions): MetadataFetcher {
  const { baseUrl, timeoutMs = METADATA_TIMEOUT_MS } = opts;
  const doFetch = opts.fetchImpl ?? fetch;

  return async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      let res: Response;
      try {
        res = await doFetch(`${baseUrl}/metadata`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ url }),
          signal: controller.signal,
        });
      } catch {
        throw new MetadataFetchError(controller.signal.aborted ? 'timeout' : 'network');
      }

      if (res.status !== 200) throw new MetadataFetchError(res.status);

      let body: unknown;
      try {
        body = await res.json();
      } catch {
        // Body is read under the same timeout; an abort here is still a timeout.
        throw new MetadataFetchError(controller.signal.aborted ? 'timeout' : 422, 'Invalid JSON body');
      }
      return parseMetadataBody(body, url);
    } finally {
      clearTimeout(timer);
    }
  };
}

/** Validate a 200 body. Missing/odd fields become null; an unknown `source` falls back to the app's guess (T-08). */
export function parseMetadataBody(body: unknown, requestedUrl: string): MetadataResult {
  if (typeof body !== 'object' || body === null) {
    throw new MetadataFetchError(422, 'Metadata body is not an object');
  }
  const b = body as Record<string, unknown>;
  const source = SOURCES.find((s) => s === b.source) ?? detectSource(requestedUrl);
  return {
    url: typeof b.url === 'string' && b.url ? b.url : requestedUrl,
    title: stringOrNull(b.title),
    thumbnailUrl: stringOrNull(b.thumbnailUrl),
    source,
  };
}

/**
 * Stand-in until D ships POST /metadata. Deterministic, offline, ~300 ms.
 * A URL containing "mock-fail" fails with 422 so the FAILED state can be tried in the UI.
 * Titles are prefixed "[mock]" so they are easy to spot in dev data.
 */
export function createMockMetadataFetcher(delayMs = 300): MetadataFetcher {
  return async (url) => {
    await new Promise((r) => setTimeout(r, delayMs));
    if (url.includes('mock-fail')) throw new MetadataFetchError(422, 'Mock failure');
    const source = detectSource(url);
    return { url, title: `[mock] ${source} ${url.replace(/^https?:\/\//, '')}`, thumbnailUrl: null, source };
  };
}

/** The fetcher the app uses: real HTTP when EXPO_PUBLIC_METADATA_URL is set, otherwise the mock. */
export const fetchMetadata: MetadataFetcher =
  METADATA_BASE_URL
    ? withMetadataMonitoring(
        createHttpMetadataFetcher({
          baseUrl: METADATA_BASE_URL,
        }),
      )
    : createMockMetadataFetcher();

function stringOrNull(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

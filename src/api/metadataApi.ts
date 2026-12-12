import type { MetadataResult } from '../domain/types';

export const METADATA_BASE_URL = ''; // TODO: from config / env (Render URL)
export const METADATA_TIMEOUT_MS = 10_000; // T-06

const USE_MOCK = true; // until D ships POST /metadata

/**
 * POST {BASE}/metadata { url } with AbortController timeout.
 * Throws MetadataFetchError for any non-200 / timeout / network error.
 */
export async function fetchMetadata(url: string): Promise<MetadataResult> {
  if (USE_MOCK) return mockFetchMetadata(url);
  // TODO: real fetch
  throw new Error('not implemented');
}

async function mockFetchMetadata(url: string): Promise<MetadataResult> {
  // TODO: return hard-coded title/thumbnail, optionally simulate failures
  throw new Error('not implemented');
}

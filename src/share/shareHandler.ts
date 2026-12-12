import { extractFirstUrl } from '../domain/urlParser';

export type ShareResult =
  | { ok: true; url: string; subject?: string }
  | { ok: false; reason: 'no_url' | 'error' };

/** Pure function: shared payload -> URL (testable without a device). */
export function parseSharedContent(payload: { text?: string | null; subject?: string | null }): ShareResult {
  // TODO: extractFirstUrl(payload.text); EXTRA_SUBJECT as title hint if the lib exposes it
  throw new Error('not implemented');
}

/**
 * Hook used in app/_layout.tsx. Wraps expo-share-intent (warm + cold start),
 * calls parseSharedContent, then router.push('/add', { url }) or reports error.
 */
export function useShareHandler(): void {
  // TODO: useShareIntent() -> parse -> navigate -> resetShareIntent()
  // TODO: report save_failed(no_url) through the analytics wrapper (C)
}

import Constants, { ExecutionEnvironment } from 'expo-constants';
import { router, useRootNavigationState, type Href } from 'expo-router';
import { useShareIntent } from 'expo-share-intent';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { extractFirstUrl } from '../domain/urlParser';

export type ShareResult =
  | { ok: true; url: string; subject?: string }
  | { ok: false; reason: 'no_url' | 'error' };

const MAX_SUBJECT_LENGTH = 300;
const IS_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/**
 * Pure function: shared payload -> URL (testable without a device). (T-07)
 * The URL is the first http(s) URL in `text`, falling back to `subject` (some apps put it there).
 * `subject` (Android EXTRA_SUBJECT) is returned as a title hint with any URLs removed,
 * and only when some text is left.
 */
export function parseSharedContent(payload: { text?: string | null; subject?: string | null }): ShareResult {
  const text = payload.text ?? '';
  const rawSubject = (payload.subject ?? '').replace(/\s+/g, ' ').trim();

  const url = extractFirstUrl(text) ?? extractFirstUrl(rawSubject);
  if (!url) return { ok: false, reason: 'no_url' };

  const subject = rawSubject
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_SUBJECT_LENGTH)
    .trim();

  return subject ? { ok: true, url, subject } : { ok: true, url };
}

/** Route the share opens (decisions.md section 5). Params: `url`, and `subject` when present. */
export const SHARE_TARGET_PATHNAME = '/add';

export interface ShareHandlerOptions {
  /**
   * Called once per received share, before navigating. Hook for analytics (C):
   * `share_received` on ok, `save_failed { entry: 'share', reason }` otherwise.
   */
  onShare?: (result: ShareResult) => void;
}

/**
 * Call once in the root layout (app/_layout.tsx), which must render a navigator.
 * Receives Android ACTION_SEND text (cold and warm start) via expo-share-intent, parses it,
 * then opens `/add?url=…&subject=…`. No URL in the share -> no navigation, `onShare` gets `no_url`.
 * Never saves by itself: the user confirms on /add (Flow 1).
 *
 * NOT unit-tested: needs a dev build on a physical Android device (AGENTS.md risk #1).
 */
export function useShareHandler(options: ShareHandlerOptions = {}): void {
  const { hasShareIntent, shareIntent, resetShareIntent, error } = useShareIntent({
    // MVP is Android-only. Expo Go has no share-intent native module, so it is off there too.
    disabled: Platform.OS !== 'android' || IS_EXPO_GO,
    resetOnBackground: true,
  });
  // Cold start: the share arrives before the root navigator is mounted; navigating then throws.
  const navigationReady = Boolean(useRootNavigationState()?.key);

  // Latest callback without re-running the share effect; declared first so it updates first.
  const onShareRef = useRef(options.onShare);
  useEffect(() => {
    onShareRef.current = options.onShare;
  });

  useEffect(() => {
    if (!navigationReady) return;

    if (error) {
      resetShareIntent();
      onShareRef.current?.({ ok: false, reason: 'error' });
      return;
    }
    if (!hasShareIntent) return;

    const result = parseSharedContent({
      text: shareIntent.text ?? shareIntent.webUrl,
      subject: shareIntent.meta?.title, // EXTRA_TITLE, or EXTRA_SUBJECT via plugins/withShareSubject.js
    });
    resetShareIntent(); // consume first, so a re-render cannot handle the same share twice
    onShareRef.current?.(result);

    if (result.ok) {
      router.push({
        // '/add' is B's screen; cast until it exists in the typed-routes list.
        pathname: SHARE_TARGET_PATHNAME as never,
        params: result.subject ? { url: result.url, subject: result.subject } : { url: result.url },
      } as Href);
    }
    // resetShareIntent is a new function every render; the effect must key on the intent only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigationReady, hasShareIntent, shareIntent, error]);
}

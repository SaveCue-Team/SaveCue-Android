import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';
import { withContentMonitoring } from '../analytics/contentAnalytics';
import { appDeepLink } from '../domain/appLinks';
import type { Source } from '../domain/types';
import { isValidHttpUrl } from '../domain/urlParser';

/** Matches `content_opened.opened_in` (decisions.md section 7). */
export type OpenedIn = 'app' | 'browser' | 'failed';

export interface OpenContentDeps {
  canOpenURL(url: string): Promise<boolean>;
  openURL(url: string): Promise<unknown>;
  /** In-app browser (Custom Tab), used when Android has no handler for the https URL. */
  openInAppBrowser(url: string): Promise<unknown>;
}

/**
 * Open a saved bookmark outside SaveCue. Never throws.
 *  1. YouTube / Facebook: the app's own deep link, if the app is installed      -> 'app'
 *  2. The https URL through Android (default browser, or an app via App Links)  -> 'browser'
 *  3. In-app browser tab as a last resort                                        -> 'browser'
 *  4. Nothing worked                                                             -> 'failed'
 * Step 2 is reported as 'browser' even when Android routes it to an installed app (TikTok,
 * or YouTube/Facebook if step 1 was skipped), because the app cannot see which one opened.
 */
export function createOpenContent(deps: OpenContentDeps) {
  return async function openContent(bookmark: { url: string; source: Source }): Promise<OpenedIn> {
    const { url, source } = bookmark;
    if (!isValidHttpUrl(url)) return 'failed'; // only ever hand http(s) to other apps

    const deepLink = appDeepLink(url, source);
    if (deepLink && (await attempt(() => deps.canOpenURL(deepLink)))) {
      if (await attempt(() => deps.openURL(deepLink).then(() => true))) return 'app';
    }
    if (await attempt(() => deps.openURL(url).then(() => true))) return 'browser';
    if (await attempt(() => deps.openInAppBrowser(url).then(() => true))) return 'browser';
    return 'failed';
  };
}

/** Used by screens. Monitoring is handled automatically. */
export const openContent = withContentMonitoring(
  createOpenContent({
    canOpenURL: (u) => Linking.canOpenURL(u),
    openURL: (u) => Linking.openURL(u),
    openInAppBrowser: (u) => WebBrowser.openBrowserAsync(u),
  }),
);

async function attempt(fn: () => Promise<boolean>): Promise<boolean> {
  try {
    return (await fn()) === true;
  } catch {
    return false;
  }
}

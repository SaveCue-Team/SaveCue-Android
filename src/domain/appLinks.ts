import type { Source } from './types';
import { getHostname } from './urlParser';

/*
 * Native-app deep links for opening saved content (decisions.md section 1: "mở bằng Intent").
 * Only schemes that are stable and accept an arbitrary item are used. TikTok has none, so
 * TikTok links go through the plain https URL (Android App Links still route it to the app).
 *
 * Every scheme used here must also be listed in plugins/withOpenContentQueries.js, otherwise
 * Android 11+ package visibility makes canOpenURL() return false.
 */
export const APP_LINK_SCHEMES = ['vnd.youtube', 'fb'] as const;

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** The 11-char video id of a YouTube watch/shorts/live/embed or youtu.be URL, else null. */
export function youtubeVideoId(url: string): string | null {
  const host = getHostname(url);
  if (!host) return null;
  const m = /^https?:\/\/[^/?#]+([^?#]*)(?:\?([^#]*))?/i.exec(url.trim());
  if (!m) return null;
  const path = m[1] ?? '';
  const query = m[2] ?? '';

  let id: string | undefined;
  if (host === 'youtu.be') {
    id = path.split('/')[1];
  } else if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
    const seg = path.split('/');
    if (seg[1] === 'watch') {
      id = query.split('&').find((p) => p.startsWith('v='))?.slice(2);
    } else if (['shorts', 'live', 'embed'].includes(seg[1])) {
      id = seg[2];
    }
  }
  return id && YOUTUBE_ID.test(id) ? id : null;
}

/** Deep link into the source's own app, or null when the https URL should be used directly. */
export function appDeepLink(url: string, source: Source): string | null {
  switch (source) {
    case 'youtube': {
      const id = youtubeVideoId(url);
      return id ? `vnd.youtube:${id}` : null;
    }
    case 'facebook':
      return `fb://facewebmodal/f?href=${encodeURIComponent(url)}`;
    default:
      return null;
  }
}

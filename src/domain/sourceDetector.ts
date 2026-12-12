import type { Source } from './types';
import { getHostname } from './urlParser';

const RULES: ReadonlyArray<{ source: Source; domains: string[] }> = [
  { source: 'youtube', domains: ['youtube.com', 'youtu.be'] },
  { source: 'tiktok', domains: ['tiktok.com'] },
  { source: 'facebook', domains: ['facebook.com', 'fb.com', 'fb.watch', 'fb.me'] },
];

/** Guess source from the domain; works offline. (T-08) Server may refine it later. */
export function detectSource(url: string): Source {
  const host = getHostname(url);
  if (!host) return 'web';

  for (const rule of RULES) {
    // Exact or subdomain match ("m.youtube.com"), never "notyoutube.com".
    if (rule.domains.some((d) => host === d || host.endsWith(`.${d}`))) {
      return rule.source;
    }
  }
  return 'web';
}
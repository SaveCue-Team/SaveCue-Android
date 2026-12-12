import { InvalidUrlError } from './errors';

/*
 * NOTE: parsed by hand on purpose. React Native's built-in `URL` is only
 * partially implemented (searchParams methods throw "not implemented"
 * unless react-native-url-polyfill is installed), so we avoid it here.
 *
 * Normalization rules below are PROPOSED, pending team confirmation
 * (add a line to decisions.md once agreed).
 */

const URL_IN_TEXT = /https?:\/\/[^\s<>"'`]+/i;
const URL_PARTS = /^(https?):\/\/([^/?#]*)([^?#]*)(?:\?([^#]*))?(?:#.*)?$/i;
const MAX_URL_LENGTH = 2048;

// Tracking params removed on every site.
const GLOBAL_TRACKING = new Set(['fbclid', 'gclid', 'igshid', 'ttclid', 'mibextid']);
// Removed only on YouTube hosts (`si` / `feature` can be meaningful elsewhere).
const YOUTUBE_TRACKING = new Set(['si', 'feature', 'pp']);

/** Return the first http(s) URL found in a shared text, or null. (T-07) */
export function extractFirstUrl(text: string): string | null {
  const match = URL_IN_TEXT.exec(text ?? '');
  if (!match) return null;

  let url = match[0];
  // Strip trailing sentence punctuation; strip ")" only if unbalanced.
  for (;;) {
    const last = url[url.length - 1];
    if (last !== undefined && '.,;:!?\'"]}'.includes(last)) {
      url = url.slice(0, -1);
    } else if (last === ')' && count(url, ')') > count(url, '(')) {
      url = url.slice(0, -1);
    } else {
      break;
    }
  }
  return url.length > 'https://'.length ? url : null;
}

/** Lowercased hostname without port/userinfo, or null if unparsable. */
export function getHostname(raw: string): string | null {
  const parts = parse(raw);
  return parts ? parts.host : null;
}

export function isValidHttpUrl(raw: string): boolean {
  return parse(raw) !== null;
}

/**
 * Canonical form used as the stored `url`:
 *  - trim, http/https only, lowercase host, default port removed, userinfo removed
 *  - fragment dropped, trailing slashes removed from the path
 *  - tracking params removed (utm_*, fbclid, gclid, ...; `si`/`feature` on YouTube)
 *  - TikTok: whole query dropped
 *  - everything else (YouTube `v=`, Facebook `v=`, ...) kept in original order
 * Throws InvalidUrlError.
 */
export function normalizeUrl(raw: string): string {
  const parts = parse(raw);
  if (!parts) throw new InvalidUrlError();

  const { scheme, host, port, path, query } = parts;
  const hostPort = port ? `${host}:${port}` : host;
  const cleanPath = path.replace(/\/+$/, '');
  const cleanQuery = cleanQueryString(host, query);

  return `${scheme}://${hostPort}${cleanPath}${cleanQuery ? `?${cleanQuery}` : ''}`;
}

// ---------------------------------------------------------------- internals

interface UrlParts {
  scheme: 'http' | 'https';
  host: string;
  port: string | null; // null when absent or default
  path: string;
  query: string;
}

function parse(raw: string): UrlParts | null {
  if (typeof raw !== 'string') return null;
  const input = raw.trim();
  if (!input || input.length > MAX_URL_LENGTH || /\s/.test(input)) return null;

  const m = URL_PARTS.exec(input);
  if (!m) return null;

  const scheme = m[1].toLowerCase() as 'http' | 'https';
  let authority = m[2];
  const at = authority.lastIndexOf('@');
  if (at !== -1) authority = authority.slice(at + 1);
  if (!authority || authority.startsWith('[')) return null; // no IPv6 literals in MVP

  const hp = /^([^:]+)(?::(\d+))?$/.exec(authority);
  if (!hp) return null;

  const host = hp[1].toLowerCase();
  if (!isPlausibleHost(host)) return null;

  const defaultPort = scheme === 'https' ? '443' : '80';
  const port = hp[2] && hp[2] !== defaultPort ? hp[2] : null;

  return { scheme, host, port, path: m[3] ?? '', query: m[4] ?? '' };
}

function isPlausibleHost(host: string): boolean {
  if (host === 'localhost') return true;
  if (!host.includes('.')) return false;
  if (host.startsWith('.') || host.endsWith('.') || host.includes('..')) return false;
  return true;
}

function cleanQueryString(host: string, query: string): string {
  if (!query) return '';
  if (hostIs(host, 'tiktok.com')) return '';

  const isYoutube = hostIs(host, 'youtube.com') || hostIs(host, 'youtu.be');
  return query
    .split('&')
    .filter((pair) => {
      if (!pair) return false;
      const key = pair.split('=')[0].toLowerCase();
      if (key.startsWith('utm_')) return false;
      if (GLOBAL_TRACKING.has(key)) return false;
      if (isYoutube && YOUTUBE_TRACKING.has(key)) return false;
      return true;
    })
    .join('&');
}

function hostIs(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

function count(s: string, ch: string): number {
  let n = 0;
  for (const c of s) if (c === ch) n++;
  return n;
}
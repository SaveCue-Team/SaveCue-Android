import { detectSource } from '../domain/sourceDetector';
import { getHostname } from '../domain/urlParser';
import { normalizeUrl } from './normalizeUrl';

const SOURCE_LABELS: Record<string, string> = {
    youtube: 'YouTube',
    tiktok: 'TikTok',
    facebook: 'Facebook',
    web: 'Web',
};

const MAX_ID_LENGTH = 32;
/** Query parameters that carry the content id (YouTube/Facebook `v`, Facebook post and photo ids). */
const ID_PARAMS = ['v', 'story_fbid', 'fbid'];
/** Path segments that name a page type, not the content (e.g. Facebook `permalink.php?story_fbid=…`). */
const GENERIC_SEGMENTS = /^(?:permalink|story|photo|photos|video|videos|watch|posts|index|default|view)$/i;

function safeDecode(value: string): string {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

/** The most identifying part of a link: an id parameter, else the last meaningful path segment, else the host. */
function getUrlId(url: string): string | null {
    try {
        const parsed = new URL(url);
        const paramId = ID_PARAMS.map(name => parsed.searchParams.get(name)).find(Boolean);
        const segment = parsed.pathname.split('/').filter(Boolean).at(-1)?.replace(/\.(?:html?|php|aspx?)$/i, '');
        const raw = paramId || (segment && !GENERIC_SEGMENTS.test(segment) ? segment : '');
        const id = safeDecode(raw).normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, '').trim();
        if (id) return id.length > MAX_ID_LENGTH ? `${id.slice(0, MAX_ID_LENGTH)}…` : id;
    } catch {
        // fall through to the host
    }
    return getHostname(url)?.replace(/^www\./, '') ?? null;
}

/**
 * Placeholder shown while a link has no real title (metadata pending or unavailable):
 * "Bookmark <source> <id>", e.g. "Bookmark Facebook 1Bwxg9HByr" (backlog N2).
 * It is never stored as the title (backlog A9, P-31).
 */
export function getUrlFallbackTitle(input: string): string | null {
    let url: string;
    try {
        url = normalizeUrl(input);
    } catch {
        return null;
    }
    const id = getUrlId(url);
    if (!id) return null;
    const label = SOURCE_LABELS[detectSource(url)] ?? 'Web';
    return `Bookmark ${label} ${id}`;
}

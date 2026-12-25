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

function safeDecode(value: string): string {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

/** The most identifying part of a link: YouTube `v`, else the last path segment, else the host. */
function getUrlId(url: string): string | null {
    try {
        const parsed = new URL(url);
        const videoId = parsed.searchParams.get('v');
        const segment = parsed.pathname.split('/').filter(Boolean).at(-1);
        const raw = videoId || (segment ? segment.replace(/\.(?:html?|php|aspx?)$/i, '') : '');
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

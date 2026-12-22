import type { BookmarkSource } from '../types/bookmark';
import { normalizeUrl } from './normalizeUrl';

const SOURCE_RULES: readonly { source: Exclude<BookmarkSource, 'device'>; domains: string[] }[] = [
    { source: 'youtube', domains: ['youtube.com', 'youtu.be'] },
    { source: 'tiktok', domains: ['tiktok.com'] },
    { source: 'facebook', domains: ['facebook.com', 'fb.com', 'fb.watch', 'fb.me'] },
];

export function detectBookmarkSource(value: string): Exclude<BookmarkSource, 'device'> {
    const hostname = new URL(normalizeUrl(value)).hostname.toLowerCase();
    const rule = SOURCE_RULES.find(candidate => candidate.domains.some(domain =>
        hostname === domain || hostname.endsWith(`.${domain}`)
    ));
    return rule?.source ?? 'web';
}

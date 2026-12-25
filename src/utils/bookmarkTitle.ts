import type { Source } from '../domain/types';

const SOURCE_LABELS: Record<Source, string> = {
    youtube: 'YouTube',
    tiktok: 'TikTok',
    facebook: 'Facebook',
    web: 'Web',
    device: 'Thiết bị',
};

const PLACEHOLDER = /^Bookmark (?:YouTube|TikTok|Facebook|Web|Thiết bị) \d+$/;

/**
 * Name shown for a link that has no real title (metadata pending or unavailable):
 * "Bookmark <source> <n>", n = its position among bookmarks of that source by save time (backlog N2).
 * Computed when the list is shown and never stored as the title (backlog A9, P-31), so a title
 * fetched later still fills in. The number can shift when an earlier bookmark of that source is deleted.
 */
export function getPlaceholderTitle(source: Source, position: number): string {
    return `Bookmark ${SOURCE_LABELS[source] ?? 'Web'} ${position}`;
}

export function isPlaceholderTitle(title: string): boolean {
    return PLACEHOLDER.test(title.trim());
}

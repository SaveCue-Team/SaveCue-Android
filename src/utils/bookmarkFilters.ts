import type { Bookmark, BookmarkContentType, BookmarkSource, BookmarkStatus } from '../types/bookmark';

/** Selected options per category. An empty category does not filter anything. */
export type BookmarkFilters = {
    types: BookmarkContentType[];
    sources: BookmarkSource[];
    statuses: BookmarkStatus[];
    tags: string[];
};

export const NO_FILTERS: BookmarkFilters = { types: [], sources: [], statuses: [], tags: [] };

export const SOURCE_LABELS: Record<BookmarkSource, string> = {
    youtube: 'YouTube',
    tiktok: 'TikTok',
    facebook: 'Facebook',
    web: 'Web',
    device: 'Thiết bị',
};

/** Select an option, or deselect it when it is already selected. */
export function toggleOption<Option>(selected: Option[], option: Option): Option[] {
    return selected.includes(option)
        ? selected.filter(item => item !== option)
        : [...selected, option];
}

export function countActiveFilters(filters: BookmarkFilters): number {
    return filters.types.length + filters.sources.length + filters.statuses.length + filters.tags.length;
}

/** Options inside one category are alternatives (OR); categories and the search text combine (AND). */
export function filterBookmarks(bookmarks: Bookmark[], searchQuery: string, filters: BookmarkFilters): Bookmark[] {
    const query = searchQuery.trim().toLowerCase();
    const matches = <Option>(selected: Option[], value: Option) => selected.length === 0 || selected.includes(value);

    return bookmarks.filter(bookmark =>
        [bookmark.title, bookmark.alias, bookmark.url, SOURCE_LABELS[bookmark.source], ...bookmark.tags]
            .some(value => Boolean(value) && value!.toLowerCase().includes(query))
        && matches(filters.types, bookmark.contentType)
        && matches(filters.sources, bookmark.source)
        && matches(filters.statuses, bookmark.status)
        && (filters.tags.length === 0 || bookmark.tags.some(tag => filters.tags.includes(tag)))
    );
}

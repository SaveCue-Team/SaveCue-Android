export type BookmarkStatus = 'UNREAD' | 'IN_PROGRESS' | 'DONE';
export type BookmarkSource = 'youtube' | 'tiktok' | 'facebook' | 'web' | 'device';
export type BookmarkContentType = 'VIDEO' | 'ARTICLE' | 'IMAGE' | 'DOCUMENT';

export type BookmarkFile = {
    uri: string;
    name: string;
    mimeType: string;
    kind: 'IMAGE' | 'DOCUMENT';
    size?: number;
};

export type AddBookmarkInitialData = {
    title?: string;
    url?: string;
    source?: Exclude<BookmarkSource, 'device'>;
    thumbnailUrl?: string | null;
};

export type BookmarkRecord = {
    id: string;
    url: string;
    title: string | null;
    alias: string | null;
    thumbnailUrl: string | null;
    source: BookmarkSource;
    file?: BookmarkFile;
    status: BookmarkStatus;
    remindAt: number | null;
    tags: string[];
    createdAt: number;
};

export type Bookmark = BookmarkRecord & {
    contentType: BookmarkContentType;
};

export type NewBookmarkData = Bookmark;

export type BookmarkMetadata = {
    url: string;
    title: string | null;
    thumbnailUrl: string | null;
    source: Exclude<BookmarkSource, 'device'>;
};

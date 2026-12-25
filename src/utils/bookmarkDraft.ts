import type { AddBookmarkInitialData, BookmarkFile, BookmarkSource, BookmarkStatus, BookmarkMetadata, NewBookmarkData } from '../types/bookmark';
import { normalizeUrl } from './normalizeUrl';
import { detectBookmarkSource } from './bookmarkSource';
import { getUrlFallbackTitle } from './bookmarkTitle';

export { detectBookmarkSource } from './bookmarkSource';

export type BookmarkDraft = {
    url: string;
    title: string;
    /** Typed by the user or sent by the sharing app (P-05): metadata must not replace it. */
    keepTitle: boolean;
    source: Exclude<BookmarkSource, 'device'> | null;
    /** Picked by the user: metadata must not replace it. */
    keepSource: boolean;
    thumbnailUrl: string;
    thumbnailKind: 'auto' | 'remote' | 'local';
    thumbnailFile: BookmarkFile | null;
    file: BookmarkFile | null;
    alias: string;
    tags: string[];
    status: BookmarkStatus;
    remindAt: number | null;
};

export function createBookmarkDraft(initialData: AddBookmarkInitialData | null = null): BookmarkDraft {
    return {
        url: initialData?.url ?? '',
        title: initialData?.title ?? '',
        keepTitle: Boolean(initialData?.title?.trim()),
        source: initialData?.source ?? (isValidBookmarkUrl(initialData?.url ?? '') ? detectBookmarkSource(initialData!.url!) : null),
        keepSource: false,
        thumbnailUrl: initialData?.thumbnailUrl ?? '',
        thumbnailKind: 'auto',
        thumbnailFile: null,
        file: null,
        alias: '',
        tags: [],
        status: 'UNREAD',
        remindAt: null,
    };
}

export function isValidBookmarkUrl(value: string): boolean {
    try {
        normalizeUrl(value);
        return true;
    } catch {
        return false;
    }
}

export function changeDraftUrl(draft: BookmarkDraft, url: string): BookmarkDraft {
    return { ...draft, url, file: null, title: '', keepTitle: false, keepSource: false, thumbnailUrl: draft.thumbnailKind === 'auto' ? '' : draft.thumbnailUrl, source: isValidBookmarkUrl(url) ? detectBookmarkSource(url) : null };
}

export function changeDraftFile(draft: BookmarkDraft, file: BookmarkFile): BookmarkDraft {
    return { ...draft, file, url: '', title: file.name, keepTitle: false, source: null, keepSource: false, thumbnailUrl: draft.thumbnailKind === 'auto' ? '' : draft.thumbnailUrl };
}

export function applyBookmarkMetadata(draft: BookmarkDraft, metadata: BookmarkMetadata): BookmarkDraft {
    return {
        ...draft,
        title: draft.keepTitle && draft.title.trim() ? draft.title : metadata.title ?? draft.title,
        source: draft.keepSource ? draft.source : metadata.source,
        thumbnailUrl: draft.thumbnailKind === 'auto' ? metadata.thumbnailUrl ?? '' : draft.thumbnailUrl,
    };
}

/**
 * Apply `change` only while the draft still points at `url` (as normalized by normalizeUrl),
 * so a late metadata response can never end up on another link.
 */
export function changeDraftForUrl(draft: BookmarkDraft, url: string, change: (draft: BookmarkDraft) => BookmarkDraft): BookmarkDraft {
    if (draft.file || !isValidBookmarkUrl(draft.url) || normalizeUrl(draft.url) !== url) return draft;
    return change({ ...draft, url });
}

export function applyFallbackTitle(draft: BookmarkDraft): BookmarkDraft {
    if (draft.file || draft.title.trim()) return draft;
    const title = getUrlFallbackTitle(draft.url);
    return title ? { ...draft, title } : draft;
}

export function getBookmarkDraftError(draft: BookmarkDraft): string | null {
    if (draft.file && draft.url.trim()) return 'Chỉ lưu một liên kết hoặc một file cho mỗi bookmark.';
    if (!draft.file && !isValidBookmarkUrl(draft.url)) return 'Vui lòng nhập liên kết hợp lệ hoặc chọn file.';
    if (draft.file && !draft.file.uri) return 'Không thể truy cập file đã chọn. Vui lòng chọn lại.';
    if (draft.file && !draft.title.trim()) return 'Chưa có tiêu đề cho file đã chọn. Vui lòng chọn lại.';
    if (!draft.file && !draft.source) return 'Vui lòng chọn nguồn nội dung.';
    if (draft.thumbnailKind === 'local' && (!draft.thumbnailFile || draft.thumbnailFile.uri !== draft.thumbnailUrl)) return 'Ảnh thu nhỏ đã chọn không hợp lệ. Hãy chọn lại ảnh.';
    if (draft.thumbnailKind !== 'local' && draft.thumbnailUrl.trim() && !isValidBookmarkUrl(draft.thumbnailUrl)) return 'Liên kết ảnh thu nhỏ không hợp lệ.';
    if (draft.remindAt !== null && (!Number.isFinite(draft.remindAt) || draft.remindAt <= Date.now())) return 'Thời gian nhắc phải nằm trong tương lai.';
    return null;
}

/**
 * A link may be saved without a title: the repository looks it up in the background (T-09).
 * A title that is only the URL placeholder is never stored, pending or not (backlog A9):
 * the repository keeps any title it is given and would never replace the guess.
 */
export function buildBookmark(draft: BookmarkDraft, { metadataPending = false } = {}): NewBookmarkData {
    if (!metadataPending) draft = applyFallbackTitle(draft);
    const error = getBookmarkDraftError(draft);
    if (error) throw new Error(error);
    const source = draft.file ? 'device' : draft.source!;
    const title = draft.title.trim();
    // A title that is only the URL's last segment is a placeholder, not a real title: store none,
    // so the metadata fetched after saving can fill in the page title (backlog A9). The UI still shows the placeholder.
    const isPlaceholderTitle = !draft.file && title === getUrlFallbackTitle(draft.url);
    return {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        url: draft.file ? '' : normalizeUrl(draft.url),
        file: draft.file ?? undefined,
        title: isPlaceholderTitle ? null : title || null,
        alias: draft.alias.trim() || null,
        thumbnailUrl: draft.thumbnailUrl.trim()
            ? (draft.thumbnailKind === 'local' ? draft.thumbnailUrl : normalizeUrl(draft.thumbnailUrl))
            : (draft.thumbnailKind === 'auto' && draft.file?.kind === 'IMAGE' ? draft.file.uri : null),
        source,
        status: draft.status,
        tags: [...draft.tags],
        remindAt: draft.remindAt,
        createdAt: Date.now(),
        contentType: draft.file?.kind ?? (source === 'web' ? 'ARTICLE' : 'VIDEO'),
    };
}

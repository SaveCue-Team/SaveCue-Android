import type { BookmarkRecord } from './bookmark';

export type NotificationType =
    | 'PERSONAL_REMINDER'
    | 'UNREAD_COUNT'
    | 'BOOKMARK_RECOMMENDATION';

export type AppNotification = {
    id: string;
    type: NotificationType;
    bookmarkId: string | null;
    title: string;
    message: string;
    createdAt: number;
    isRead: boolean;
};

export function createPersonalNotification(
    bookmark: BookmarkRecord
): AppNotification {
    return {
        id: `personal-${bookmark.id}-${bookmark.remindAt}`,
        type: 'PERSONAL_REMINDER',
        bookmarkId: bookmark.id,
        title: bookmark.alias?.trim() || bookmark.title?.trim() || bookmark.url,
        message: 'Đã đến thời gian nhắc xem lại nội dung bạn đã lưu.',
        createdAt: bookmark.remindAt ?? Date.now(),
        isRead: false,
    };
}

export function createUnreadCountNotification(
    count: number
): AppNotification {
    return {
        id: `unread-count-${Date.now()}`,
        type: 'UNREAD_COUNT',
        bookmarkId: null,
        title: `Bạn có ${count} Bookmark chưa xem`,
        message: 'Có những nội dung thú vị đang chờ bạn.',
        createdAt: Date.now(),
        isRead: false,
    };
}

export function createRecommendationNotification(
    bookmark: BookmarkRecord
): AppNotification {
    return {
        id: `recommendation-${bookmark.id}-${Date.now()}`,
        type: 'BOOKMARK_RECOMMENDATION',
        bookmarkId: bookmark.id,
        title: bookmark.alias?.trim() || bookmark.title?.trim() || bookmark.url,
        message: 'Đã lâu bạn chưa xem lại nội dung này. Hãy dành chút thời gian khám phá nhé!',
        createdAt: Date.now(),
        isRead: false,
    };
}

import { normalizeTag } from '../domain/normalize';
import type { Bookmark as CoreBookmark } from '../domain/types';
import type { createBookmarksStore } from '../store/bookmarksStore';
import { createPersonalNotification } from '../types/notification';
import { getNewTagError } from '../utils/tags';
import type { ApiBindings, Bookmark, BookmarkChanges } from './contracts';
import { DataError } from './errors';

type CoreStore = ReturnType<typeof createBookmarksStore>;

/**
 * Connects the UI data layer to the Android core store (SQLite).
 * The core has no storage for these, so here:
 *  - device files and local thumbnails are rejected with a message instead of being silently lost;
 *  - tags not attached to any bookmark, and notification read flags, last until the app restarts.
 */
export function createCoreBindings(store: CoreStore): ApiBindings {
    const sessionTags = new Set<string>();
    const readNotifications = new Set<string>();
    let reading: Promise<CoreBookmark[]> | null = null;

    /** A newer load() (e.g. metadata arrived) can supersede ours; wait for the newest one. */
    const settled = () => new Promise<void>(resolve => {
        if (!store.getState().loading) return resolve();
        const unsubscribe = store.subscribe(state => {
            if (state.loading) return;
            unsubscribe();
            resolve();
        });
    });

    /** Shared by the three list() calls the library makes in parallel. */
    const readItems = () => {
        reading ??= (async () => {
            await store.getState().init();
            await store.getState().load();
            await settled();
            const { items, error } = store.getState();
            if (error) throw error;
            return items;
        })().finally(() => { reading = null; });
        return reading;
    };

    const find = async (id: string) => {
        await settled();
        const { items, error } = store.getState();
        if (error) throw error;
        const item = items.find(candidate => candidate.id === id);
        if (!item) throw new DataError('business', 'Không tìm thấy bookmark.');
        return item;
    };

    const listTags = async () => {
        const items = await readItems();
        return [...new Set([...items.flatMap(item => item.tags), ...sessionTags])].sort();
    };

    const replaceTag = async (oldName: string, newName: string | null) => {
        for (const item of await readItems()) {
            if (!item.tags.includes(oldName)) continue;
            const tags = item.tags.filter(tag => tag !== oldName);
            await store.getState().update(item.id, { tags: newName ? [...tags, newName] : tags });
        }
        sessionTags.delete(oldName);
        if (newName) sessionTags.add(newName);
    };

    const listNotifications = async () => (await readItems())
        .filter(item => item.remindAt !== null && item.remindAt <= Date.now())
        .map(item => {
            const notification = createPersonalNotification(item);
            return { ...notification, isRead: readNotifications.has(notification.id) };
        })
        .sort((first, second) => second.createdAt - first.createdAt);

    return {
        bookmarks: {
            list: async () => (await readItems()).map(toUiBookmark),

            async create(bookmark: Bookmark) {
                if (bookmark.file) {
                    throw new DataError('business', 'Phiên bản này chưa hỗ trợ lưu ảnh hoặc tệp từ thiết bị. Hãy lưu bằng liên kết.');
                }
                if (/^(file|content):/i.test(bookmark.thumbnailUrl ?? '')) {
                    throw new DataError('business', 'Phiên bản này chưa hỗ trợ ảnh thu nhỏ từ thiết bị. Hãy bỏ ảnh rồi lưu lại.');
                }
                const { id } = await store.getState().add({
                    url: bookmark.url,
                    title: bookmark.title ?? undefined,
                    alias: bookmark.alias ?? undefined,
                    tags: bookmark.tags,
                });
                try {
                    if (bookmark.status !== 'UNREAD') await store.getState().updateStatus(id, bookmark.status);
                    if (bookmark.remindAt !== null) await store.getState().setReminder(id, bookmark.remindAt);
                } catch (error) {
                    // The form will report failure, so do not leave a half-saved row to be duplicated on retry.
                    await store.getState().remove(id).catch(() => undefined);
                    throw error;
                }
                return toUiBookmark(await find(id));
            },

            async update(id: string, changes: BookmarkChanges) {
                const current = await find(id);
                const { alias, tags, status, remindAt } = changes;
                const reminderChanged = remindAt !== undefined && remindAt !== current.remindAt;
                if (reminderChanged && remindAt !== null && (!Number.isFinite(remindAt) || remindAt <= Date.now())) {
                    throw new DataError('validation', 'Thời gian nhắc phải nằm trong tương lai.');
                }
                if (alias !== undefined || tags !== undefined) await store.getState().update(id, { alias, tags });
                if (status !== undefined && status !== current.status) await store.getState().updateStatus(id, status);
                if (reminderChanged) await store.getState().setReminder(id, remindAt);
                return toUiBookmark(await find(id));
            },

            remove: id => store.getState().remove(id),
        },

        tags: {
            list: listTags,

            async create(name) {
                const tag = normalizeTag(name);
                const error = getNewTagError(tag, await listTags());
                if (error) throw new DataError('validation', error);
                sessionTags.add(tag);
                return tag;
            },

            async rename(oldName, newName) {
                const tag = normalizeTag(newName);
                const error = getNewTagError(tag, (await listTags()).filter(item => item !== oldName));
                if (error) throw new DataError('validation', error);
                if (tag !== oldName) await replaceTag(oldName, tag);
                return tag;
            },

            remove: name => replaceTag(name, null),
        },

        notifications: {
            list: listNotifications,

            async markRead(id) {
                const notification = (await listNotifications()).find(item => item.id === id);
                if (!notification) throw new DataError('business', 'Không tìm thấy thông báo.');
                readNotifications.add(id);
                return { ...notification, isRead: true };
            },

            async markAllRead() {
                const notifications = await listNotifications();
                notifications.forEach(item => readNotifications.add(item.id));
                return notifications.map(item => ({ ...item, isRead: true }));
            },
        },
    };
}

function toUiBookmark(item: CoreBookmark): Bookmark {
    return {
        id: item.id,
        url: item.url,
        title: item.title,
        alias: item.alias,
        thumbnailUrl: item.thumbnailUrl,
        source: item.source,
        status: item.status,
        remindAt: item.remindAt,
        tags: item.tags,
        createdAt: item.createdAt,
        contentType: item.source === 'web' ? 'ARTICLE' : 'VIDEO', // same rule as buildBookmark()
    };
}

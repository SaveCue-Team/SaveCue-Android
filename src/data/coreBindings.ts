import { normalizeTag } from '../domain/normalize';
import type { Bookmark as CoreBookmark } from '../domain/types';
import type { ReminderService } from '../reminder/reminderService';
import type { createBookmarksStore } from '../store/bookmarksStore';
import { createPersonalNotification } from '../types/notification';
import { getPlaceholderTitle } from '../utils/bookmarkTitle';
import { getNewTagError } from '../utils/tags';
import type { ApiBindings, Bookmark, BookmarkChanges } from './contracts';
import { DataError } from './errors';

type CoreStore = ReturnType<typeof createBookmarksStore>;
type ReminderActions = Pick<
    ReminderService,
    'setBookmarkReminder' | 'cancelBookmarkReminder'
>;
/** Persists the ids of notifications the user has read, so they stay read after an app restart. */
export type NotificationReadStore = {
    load(): Promise<string[]>;
    save(ids: string[]): Promise<void>;
};

/**
 * Connects the UI data layer to the Android core store (SQLite).
 * Notification read flags are kept in `readStore` when given; without it they last until the app restarts.
 */
export function createCoreBindings(
    store: CoreStore,
    reminders?: ReminderActions,
    readStore?: NotificationReadStore,
): ApiBindings {
    const setReminder = async (
        id: string,
        remindAt: number | null,
    ): Promise<void> => {
        // Preserve existing store-only behavior for tests.
        if (!reminders) {
            await store.getState().setReminder(id, remindAt);
            return;
        }

        if (remindAt === null) {
            await reminders.cancelBookmarkReminder(id);
        } else {
            await reminders.setBookmarkReminder(id, remindAt);
        }
    };    
    const readNotifications = new Set<string>();
    let readLoaded: Promise<void> | null = null;
    // A storage failure must never break the notification list: fall back to in-memory flags.
    const loadRead = () => readLoaded ??= readStore
        ? readStore.load().then(ids => { ids.forEach(id => readNotifications.add(id)); }).catch(() => undefined)
        : Promise.resolve();
    /** Keep only ids that still match a notification, so the stored list does not grow forever. */
    const saveRead = async (currentIds: string[]) => {
        if (!readStore) return;
        await readStore.save(currentIds.filter(id => readNotifications.has(id))).catch(() => undefined);
    };
    let reading: Promise<{ items: CoreBookmark[]; tags: string[] }> | null = null;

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
    const read = () => {
        reading ??= (async () => {
            await store.getState().init();
            await store.getState().load();
            await settled();
            const { items, tags, error } = store.getState();
            if (error) throw error;
            return { items, tags };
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

    /** One bookmark as the UI shows it; its placeholder number depends on the other bookmarks of its source. */
    const findUi = async (id: string) => {
        const item = await find(id);
        return toUiBookmarks(store.getState().items).find(candidate => candidate.id === item.id) ?? toUiBookmarks([item])[0];
    };

    const listTags = async () => (await read()).tags;

    const listNotifications = async () => {
        await loadRead();
        return buildNotifications((await read()).items);
    };

    const buildNotifications = (items: CoreBookmark[]) => items
        .filter(item => item.remindAt !== null && item.remindAt <= Date.now())
        .map(item => {
            const notification = createPersonalNotification(item);
            return { ...notification, isRead: readNotifications.has(notification.id) };
        })
        .sort((first, second) => second.createdAt - first.createdAt);

    return {
        bookmarks: {
            list: async () => toUiBookmarks((await read()).items),

            async create(bookmark: Bookmark) {
                const { id } = await store.getState().add({
                    url: bookmark.url,
                    title: bookmark.title ?? undefined,
                    alias: bookmark.alias ?? undefined,
                    tags: bookmark.tags,
                    thumbnailUrl: bookmark.thumbnailUrl,
                    file: bookmark.file,
                });
                try {
                    if (bookmark.status !== 'UNREAD') await store.getState().updateStatus(id, bookmark.status);
                    if (bookmark.remindAt !== null) {
                        await setReminder(id, bookmark.remindAt);
                    }
                } catch (error) {
                    // The form will report failure, so do not leave a half-saved row to be duplicated on retry.
                    await store.getState().remove(id).catch(() => undefined);
                    throw error;
                }
                return findUi(id);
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
                if (reminderChanged) {
                    await setReminder(id, remindAt);
                } else if (reminders && current.remindAt !== null && current.remindAt > Date.now()
                    && (alias !== undefined || tags !== undefined)) {
                    // The scheduled notification copies the alias and tags (I-05): reschedule it so it shows the new ones
                    // (backlog N1). The edit itself is already saved, so a failure here must not fail it.
                    await reminders.setBookmarkReminder(id, current.remindAt).catch(() => undefined);
                }
                return findUi(id);
            },

            remove: id => store.getState().remove(id),
        },

        tags: {
            list: listTags,

            async create(name) {
                const tag = normalizeTag(name);
                const error = getNewTagError(tag, await listTags());
                if (error) throw new DataError('validation', error);
                return store.getState().createTag(tag);
            },

            async rename(oldName, newName) {
                const tag = normalizeTag(newName);
                const error = getNewTagError(tag, (await listTags()).filter(item => item !== oldName));
                if (error) throw new DataError('validation', error);
                return store.getState().renameTag(oldName, tag);
            },

            remove: name => store.getState().removeTag(name),
        },

        notifications: {
            list: listNotifications,

            async markRead(id) {
                const notifications = await listNotifications();
                const notification = notifications.find(item => item.id === id);
                if (!notification) throw new DataError('business', 'Không tìm thấy thông báo.');
                readNotifications.add(id);
                await saveRead(notifications.map(item => item.id));
                return { ...notification, isRead: true };
            },

            async markAllRead() {
                const notifications = await listNotifications();
                notifications.forEach(item => readNotifications.add(item.id));
                await saveRead(notifications.map(item => item.id));
                return notifications.map(item => ({ ...item, isRead: true }));
            },
        },
    };
}

/**
 * Bookmarks as the UI shows them. A link with no title yet (metadata pending or failed) is named
 * "Bookmark <source> <n>", n = its position among all bookmarks of that source by save time (backlog N2).
 */
function toUiBookmarks(items: CoreBookmark[]): Bookmark[] {
    const positions = new Map<string, number>();
    const counts = new Map<string, number>();
    for (const item of [...items].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))) {
        const count = (counts.get(item.source) ?? 0) + 1;
        counts.set(item.source, count);
        positions.set(item.id, count);
    }
    return items.map(item => toUiBookmark(item, positions.get(item.id) ?? 1));
}

function toUiBookmark(item: CoreBookmark, position: number): Bookmark {
    return {
        id: item.id,
        url: item.url,
        title: item.title ?? (item.file ? null : getPlaceholderTitle(item.source, position)),
        alias: item.alias,
        thumbnailUrl: item.thumbnailUrl,
        source: item.source,
        file: item.file,
        status: item.status,
        remindAt: item.remindAt,
        tags: item.tags,
        createdAt: item.createdAt,
        contentType: item.file?.kind ?? (item.source === 'web' ? 'ARTICLE' : 'VIDEO'), // same rule as buildBookmark()
    };
}

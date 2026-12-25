import type { Bookmark, BookmarkChanges, BookmarkRepository, NotificationRepository, TagRepository } from './contracts';
import { libraryTagsAfterRemoval, withoutRemovedTag } from '../domain/tags';
import type { MockSeed } from './mockSeed';
import { createPersonalNotification } from '../types/notification';
import { getNewTagError } from '../utils/tags';
import { DataError } from './errors';

export function copyData<Value>(value: Value): Value {
    return JSON.parse(JSON.stringify(value)) as Value;
}

export class MockDataStore {
    data: MockSeed;
    constructor(seed: MockSeed) {
        this.data = copyData(seed);
        this.syncReminders();
    }

    syncReminders() {
        const previous = new Map(this.data.notifications.map(notification => [notification.id, notification]));
        this.data.notifications = [
            ...this.data.notifications.filter(notification => notification.type !== 'PERSONAL_REMINDER'),
            ...this.data.bookmarks.filter(bookmark => bookmark.remindAt !== null).map(bookmark => {
                const notification = createPersonalNotification(bookmark);
                const existing = previous.get(notification.id);
                return { ...notification, createdAt: existing?.createdAt ?? notification.createdAt, isRead: existing?.isRead ?? false };
            }),
        ].sort((first, second) => second.createdAt - first.createdAt);
    }
}

export class MockBookmarkRepository implements BookmarkRepository {
    constructor(private readonly database: MockDataStore) {}
    async list() { return copyData(this.database.data.bookmarks); }
    async create(bookmark: Bookmark) {
        if (this.database.data.bookmarks.some(item => item.id === bookmark.id)) throw new DataError('business', 'Bookmark đã tồn tại.');
        this.database.data.bookmarks.unshift(copyData(bookmark));
        this.database.syncReminders();
        return copyData(bookmark);
    }
    async update(id: string, changes: BookmarkChanges) {
        const bookmark = this.database.data.bookmarks.find(item => item.id === id);
        if (!bookmark) throw new DataError('business', 'Không tìm thấy bookmark.');
        if (changes.remindAt != null && (!Number.isFinite(changes.remindAt) || changes.remindAt <= Date.now())
            && changes.remindAt !== bookmark.remindAt) throw new DataError('validation', 'Thời gian nhắc phải nằm trong tương lai.');
        Object.assign(bookmark, copyData(changes));
        this.database.syncReminders();
        return copyData(bookmark);
    }
    async remove(id: string) {
        if (!this.database.data.bookmarks.some(item => item.id === id)) throw new DataError('business', 'Không tìm thấy bookmark.');
        this.database.data.bookmarks = this.database.data.bookmarks.filter(item => item.id !== id);
        this.database.syncReminders();
    }
}

export class MockTagRepository implements TagRepository {
    constructor(private readonly database: MockDataStore) {}
    async list() { return [...this.database.data.tags]; }
    async create(name: string) {
        const error = getNewTagError(name, this.database.data.tags);
        if (error) throw new DataError('validation', error);
        this.database.data.tags.push(name.trim());
        return name.trim();
    }
    async rename(oldName: string, newName: string) {
        if (!this.database.data.tags.includes(oldName)) throw new DataError('business', 'Thẻ không còn tồn tại.');
        const name = newName.trim();
        const error = getNewTagError(name, this.database.data.tags.filter(tag => tag !== oldName));
        if (error) throw new DataError('validation', error);
        this.database.data.tags = this.database.data.tags.map(tag => tag === oldName ? name : tag);
        this.database.data.bookmarks = this.database.data.bookmarks.map(bookmark => ({ ...bookmark, tags: bookmark.tags.map(tag => tag === oldName ? name : tag) }));
        return name;
    }
    async remove(name: string) {
        if (!this.database.data.tags.includes(name)) throw new DataError('business', 'Thẻ không còn tồn tại.');
        this.database.data.tags = libraryTagsAfterRemoval(this.database.data.tags, name, this.database.data.bookmarks.map(bookmark => bookmark.tags));
        this.database.data.bookmarks = this.database.data.bookmarks.map(bookmark => ({ ...bookmark, tags: withoutRemovedTag(bookmark.tags, name) }));
    }
}

export class MockNotificationRepository implements NotificationRepository {
    constructor(private readonly database: MockDataStore) {}
    async list() { return copyData(this.database.data.notifications); }
    async markRead(id: string) {
        const notification = this.database.data.notifications.find(item => item.id === id);
        if (!notification) throw new DataError('business', 'Không tìm thấy thông báo.');
        notification.isRead = true;
        return copyData(notification);
    }
    async markAllRead() {
        this.database.data.notifications.forEach(notification => { notification.isRead = true; });
        return this.list();
    }
}

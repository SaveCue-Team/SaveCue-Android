import type { Bookmark, BookmarkChanges, BookmarkRepository, NotificationRepository, TagRepository } from './contracts';
import { DataError } from './errors';
import { validateBookmark, validateList, validateNotification, validateTag, validateTags } from './validation';

function requireBinding<Binding>(binding: Binding | undefined, name: string): Binding {
    if (!binding) throw new DataError('unimplemented', `Chưa có API contract ${name}.`);
    return binding;
}

export class BoundBookmarkRepository implements BookmarkRepository {
    constructor(private readonly binding?: BookmarkRepository) {}
    async list() { return validateList(await requireBinding(this.binding, 'Bookmark').list(), validateBookmark); }
    async create(bookmark: Bookmark) { return validateBookmark(await requireBinding(this.binding, 'Bookmark').create(bookmark)); }
    async update(id: string, changes: BookmarkChanges) {
        const result = validateBookmark(await requireBinding(this.binding, 'Bookmark').update(id, changes));
        if (result.id !== id) throw new DataError('invalid-response', 'Backend trả về sai bookmark.');
        return result;
    }
    async remove(id: string) { return requireBinding(this.binding, 'Bookmark').remove(id); }
}

export class BoundTagRepository implements TagRepository {
    constructor(private readonly binding?: TagRepository) {}
    async list() { return validateTags(await requireBinding(this.binding, 'Tags').list()); }
    async create(name: string) { return validateTag(await requireBinding(this.binding, 'Tags').create(name)); }
    async rename(oldName: string, newName: string) { return validateTag(await requireBinding(this.binding, 'Tags').rename(oldName, newName)); }
    async remove(name: string) { return requireBinding(this.binding, 'Tags').remove(name); }
}

export class BoundNotificationRepository implements NotificationRepository {
    constructor(private readonly binding?: NotificationRepository) {}
    async list() { return validateList(await requireBinding(this.binding, 'Notification').list(), validateNotification); }
    async markRead(id: string) {
        const result = validateNotification(await requireBinding(this.binding, 'Notification').markRead(id));
        if (result.id !== id || !result.isRead) throw new DataError('invalid-response', 'Backend chưa xác nhận đã đọc thông báo.');
        return result;
    }
    async markAllRead() {
        const result = validateList(await requireBinding(this.binding, 'Notification').markAllRead(), validateNotification);
        if (result.some(notification => !notification.isRead)) throw new DataError('invalid-response', 'Backend chưa xác nhận đã đọc tất cả thông báo.');
        return result;
    }
}

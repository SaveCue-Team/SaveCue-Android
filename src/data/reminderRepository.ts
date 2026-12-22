import type { BookmarkRepository, ReminderRepository } from './contracts';
import { DataError } from './errors';

export class BookmarkReminderRepository implements ReminderRepository {
    constructor(private readonly bookmarks: BookmarkRepository) {}

    async list() {
        return (await this.bookmarks.list()).flatMap(bookmark => bookmark.remindAt === null
            ? [] : [{ bookmarkId: bookmark.id, remindAt: bookmark.remindAt }]);
    }

    async set(bookmarkId: string, remindAt: number) {
        if (!Number.isFinite(remindAt) || remindAt <= Date.now()) {
            throw new DataError('validation', 'Thời gian nhắc phải nằm trong tương lai.');
        }
        return this.bookmarks.update(bookmarkId, { remindAt });
    }

    async remove(bookmarkId: string) {
        return this.bookmarks.update(bookmarkId, { remindAt: null });
    }
}

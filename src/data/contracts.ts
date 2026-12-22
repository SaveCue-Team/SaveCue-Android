import type { Bookmark, BookmarkMetadata } from '../types/bookmark';
import type { AppNotification } from '../types/notification';
export type { Bookmark } from '../types/bookmark';
export type BookmarkChanges = Partial<Pick<Bookmark, 'alias' | 'tags' | 'status' | 'remindAt'>>;
export type Reminder = { bookmarkId: string; remindAt: number };

export interface BookmarkRepository {
    list(): Promise<Bookmark[]>;
    create(bookmark: Bookmark): Promise<Bookmark>;
    update(id: string, changes: BookmarkChanges): Promise<Bookmark>;
    remove(id: string): Promise<void>;
}

export interface TagRepository {
    list(): Promise<string[]>;
    create(name: string): Promise<string>;
    rename(oldName: string, newName: string): Promise<string>;
    remove(name: string): Promise<void>;
}

export interface NotificationRepository {
    list(): Promise<AppNotification[]>;
    markRead(id: string): Promise<AppNotification>;
    markAllRead(): Promise<AppNotification[]>;
}

export interface ReminderRepository {
    list(): Promise<Reminder[]>;
    set(bookmarkId: string, remindAt: number): Promise<Bookmark>;
    remove(bookmarkId: string): Promise<Bookmark>;
}

export interface MetadataRepository {
    extract(url: string, signal?: AbortSignal): Promise<BookmarkMetadata>;
}

export type ApiBindings = {
    bookmarks?: BookmarkRepository;
    tags?: TagRepository;
    notifications?: NotificationRepository;
};

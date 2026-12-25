import { libraryTagsAfterRemoval, withoutRemovedTag } from '../domain/tags';
import type { AppNotification } from '../types/notification';
import type { ApiBindings, Bookmark, BookmarkChanges, BookmarkRepository, NotificationRepository, ReminderRepository, TagRepository } from './contracts';
import { BoundBookmarkRepository, BoundNotificationRepository, BoundTagRepository } from './repositoryBindings';
import { BookmarkReminderRepository } from './reminderRepository';
import { MockBookmarkRepository, MockDataStore, MockNotificationRepository, MockTagRepository } from './mockRepositories';
import { createMockSeed, type MockSeed } from './mockSeed';
import { dataSourceConfig, parseDataSourceMode, type DataSourceMode } from './config';
import { RepositorySource, type DataSource } from './source';
import { asDataError, DataError } from './errors';
import { getBookmarkMetadata } from './metadataRepository';
import { apiBindings } from './apiBindings';

export type Resource<Value> = {
    data: Value;
    status: 'loading' | 'success' | 'error';
    error: DataError | null;
    source: DataSource | null;
    isUsingMock: boolean;
};

type LibraryState = {
    bookmarks: Resource<Bookmark[]>;
    tags: Resource<string[]>;
    notifications: Resource<AppNotification[]>;
    pending: boolean;
    writeError: DataError | null;
};

const initialResource = <Value>(data: Value): Resource<Value> => ({ data, status: 'loading', error: null, source: null, isUsingMock: false });
const initialState = (): LibraryState => ({ bookmarks: initialResource([]), tags: initialResource([]), notifications: initialResource([]), pending: false, writeError: null });

export class LibraryStore {
    private state = initialState();
    private listeners = new Set<() => void>();
    private generation = 0;
    private loading: Promise<void> | null = null;
    private readonly database: MockDataStore;
    private bookmarks!: RepositorySource<BookmarkRepository>;
    private tags!: RepositorySource<TagRepository>;
    private notifications!: RepositorySource<NotificationRepository>;
    private apiReminders!: ReminderRepository;
    private mockReminders!: ReminderRepository;
    private configurationError: DataError | null = null;
    private mode: DataSourceMode = 'api-first';

    constructor(private readonly bindings: ApiBindings = {}, mode?: string, seed: MockSeed = createMockSeed(dataSourceConfig.mockDataset)) {
        this.database = new MockDataStore(seed);
        this.configure(mode ?? dataSourceConfig.mode);
    }

    getSnapshot = () => this.state;
    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    };
    private publish(changes: Partial<LibraryState>) {
        this.state = { ...this.state, ...changes };
        this.listeners.forEach(listener => listener());
    }
    private configure(value?: string) {
        try {
            const mode = parseDataSourceMode(value);
            this.mode = mode;
            const mockBookmarks = new MockBookmarkRepository(this.database);
            const apiBookmarks = new BoundBookmarkRepository(this.bindings.bookmarks);
            this.bookmarks = new RepositorySource<BookmarkRepository>(apiBookmarks, mockBookmarks, mode);
            this.tags = new RepositorySource<TagRepository>(new BoundTagRepository(this.bindings.tags), new MockTagRepository(this.database), mode);
            this.notifications = new RepositorySource<NotificationRepository>(new BoundNotificationRepository(this.bindings.notifications), new MockNotificationRepository(this.database), mode);
            this.apiReminders = new BookmarkReminderRepository(apiBookmarks);
            this.mockReminders = new BookmarkReminderRepository(mockBookmarks);
            this.configurationError = null;
        } catch (error) {
            this.configurationError = asDataError(error);
        }
    }

    async setMode(mode: DataSourceMode) {
        if (this.state.pending) throw new DataError('busy', 'Hãy chờ thao tác ghi hoàn tất trước khi đổi nguồn dữ liệu.');
        this.generation += 1;
        this.loading = null;
        this.configure(mode);
        this.state = initialState();
        this.publish({});
        await this.load();
    }

    load = (): Promise<void> => {
        if (this.loading) return this.loading;
        if (this.state.pending) return Promise.resolve();
        const generation = ++this.generation;
        this.publish({
            bookmarks: { ...this.state.bookmarks, status: 'loading', error: null },
            tags: { ...this.state.tags, status: 'loading', error: null },
            notifications: { ...this.state.notifications, status: 'loading', error: null },
        });
        const read = async <Value, Repository>(repository: RepositorySource<Repository>, action: (selected: Repository) => Promise<Value>, data: Value): Promise<Resource<Value>> => {
            try {
                if (this.configurationError) throw this.configurationError;
                const result = await repository.read(action);
                return { data: result, status: 'success', error: null, source: repository.source, isUsingMock: repository.source === 'mock' };
            } catch (error) {
                return { data, status: 'error', error: asDataError(error), source: repository?.source ?? null, isUsingMock: repository?.source === 'mock' };
            }
        };
        const loading = Promise.all([
            read(this.bookmarks, selected => selected.list(), this.state.bookmarks.data),
            read(this.tags, selected => selected.list(), this.state.tags.data),
            read(this.notifications, selected => selected.list(), this.state.notifications.data),
        ]).then(([bookmarks, tags, notifications]) => {
            if (generation === this.generation) this.publish({ bookmarks, tags, notifications });
        }).finally(() => {
            if (generation === this.generation) this.loading = null;
        });
        this.loading = loading;
        return loading;
    };

    private async write<Result>(action: () => Promise<Result>, commit: (result: Result) => Partial<LibraryState>): Promise<Result> {
        // A background reload (e.g. metadata arrived) is short: wait for it instead of rejecting the user's action.
        if (!this.state.pending && this.loading) await this.loading.catch(() => undefined);
        if (this.state.pending || this.loading) throw new DataError('busy', 'Đang xử lý dữ liệu. Vui lòng đợi.');
        this.publish({ pending: true, writeError: null });
        try {
            const result = await action();
            this.publish(commit(result));
            if (this.bookmarks.isPinnedToMock || this.tags.isPinnedToMock) {
                this.bookmarks.pinMockWrites();
                this.tags.pinMockWrites();
                if (this.bookmarks.source === 'mock') this.notifications.pinMockWrites();
            }
            if (this.bookmarks.source === 'mock' && this.notifications.source === 'mock') {
                const data = await this.notifications.mock.list();
                this.publish({ notifications: { ...this.state.notifications, data } });
            }
            return result;
        } catch (error) {
            this.publish({ writeError: asDataError(error) });
            throw asDataError(error);
        } finally {
            this.publish({ pending: false });
        }
    }

    private updateBookmark(bookmark: Bookmark) {
        return { bookmarks: { ...this.state.bookmarks, data: this.state.bookmarks.data.map(item => item.id === bookmark.id ? bookmark : item) } };
    }
    createBookmark = (bookmark: Bookmark) => this.write(
        () => {
            if (bookmark.tags.length > 0) this.requireConsistentTagSource();
            return this.bookmarks.write(selected => selected.create(bookmark));
        },
        result => ({ bookmarks: { ...this.state.bookmarks, data: [result, ...this.state.bookmarks.data] } })
    );
    update = (id: string, changes: BookmarkChanges) => this.write(
        () => {
            if (changes.tags && changes.tags.length > 0) this.requireConsistentTagSource();
            return this.bookmarks.write(selected => selected.update(id, changes));
        },
        result => this.updateBookmark(result)
    );
    removeBookmark = (id: string) => this.write(
        () => this.bookmarks.write(selected => selected.remove(id)),
        () => ({ bookmarks: { ...this.state.bookmarks, data: this.state.bookmarks.data.filter(item => item.id !== id) } })
    );
    createTag = (name: string) => this.write(
        () => this.tags.write(selected => selected.create(name)),
        result => ({ tags: { ...this.state.tags, data: [...this.state.tags.data, result] } })
    );
    private requireConsistentTagSource() {
        if (this.state.bookmarks.status !== 'success' || this.state.tags.status !== 'success'
            || this.bookmarks.source !== this.tags.source || !this.bookmarks.source) {
            throw new DataError('business', 'Bookmark và Thẻ đang dùng nguồn dữ liệu khác nhau. Không thể thay đổi thẻ liên quan; hãy kiểm tra cấu hình Backend.');
        }
    }
    renameTag = (oldName: string, newName: string) => this.write(
        () => {
            this.requireConsistentTagSource();
            return this.tags.write(selected => selected.rename(oldName, newName));
        },
        name => ({
            tags: { ...this.state.tags, data: this.state.tags.data.map(tag => tag === oldName ? name : tag) },
            bookmarks: { ...this.state.bookmarks, data: this.state.bookmarks.data.map(bookmark => ({ ...bookmark, tags: bookmark.tags.map(tag => tag === oldName ? name : tag) })) },
        })
    );
    removeTag = (name: string) => this.write(
        () => {
            this.requireConsistentTagSource();
            return this.tags.write(selected => selected.remove(name));
        },
        () => ({
            tags: { ...this.state.tags, data: libraryTagsAfterRemoval(this.state.tags.data, name, this.state.bookmarks.data.map(bookmark => bookmark.tags)) },
            bookmarks: { ...this.state.bookmarks, data: this.state.bookmarks.data.map(bookmark => ({ ...bookmark, tags: withoutRemovedTag(bookmark.tags, name) })) },
        })
    );
    markRead = (id: string) => this.write(
        () => this.notifications.write(selected => selected.markRead(id)),
        result => ({ notifications: { ...this.state.notifications, data: this.state.notifications.data.map(item => item.id === id ? result : item) } })
    );
    markAllRead = () => this.write(
        () => this.notifications.write(selected => selected.markAllRead()),
        data => ({ notifications: { ...this.state.notifications, data } })
    );
    setReminder = (id: string, remindAt: number | null) => this.write(
        () => this.bookmarks.write(() => {
            const repository = this.bookmarks.source === 'api' ? this.apiReminders : this.mockReminders;
            return remindAt === null ? repository.remove(id) : repository.set(id, remindAt);
        }),
        result => this.updateBookmark(result)
    );
    async listReminders() {
        await this.load();
        if (this.state.bookmarks.error) throw this.state.bookmarks.error;
        return this.state.bookmarks.data.flatMap(bookmark => bookmark.remindAt === null ? [] : [{ bookmarkId: bookmark.id, remindAt: bookmark.remindAt }]);
    }
    extractMetadata = (url: string, signal?: AbortSignal) => {
        if (this.configurationError) return Promise.reject(this.configurationError);
        return getBookmarkMetadata(url, signal, this.mode);
    };
}

export const libraryStore = new LibraryStore(apiBindings);

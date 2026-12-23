import * as Notifications from 'expo-notifications';

import type {
    Bookmark as UiBookmark,
} from '../../src/data/contracts';

import {
    createCoreBindings,
} from '../../src/data/coreBindings';

import {
    LibraryStore,
} from '../../src/data/libraryStore';

import {
    runMigrations,
} from '../../src/db/migrations';

import {
    SqliteBookmarkRepository,
} from '../../src/repository/sqliteBookmarkRepository';

import {
    createBookmarksStore,
} from '../../src/store/bookmarksStore';

import {
    createReminderService,
} from '../../src/reminder/reminderService';

import {
    cancelNotification,
    getReminderIdentifier,
} from '../../src/reminder/notificationService';

import {
    createTestDb,
} from '../helpers/nodeSqliteDb';

jest.mock('../../src/data/apiBindings', () => ({
    apiBindings: {},
}));

jest.mock('../../src/analytics/crashReporter', () => ({
    reportError: jest.fn(),
}));

const schedule = jest.mocked(
    Notifications.scheduleNotificationAsync,
);

const cancel = jest.mocked(
    Notifications.cancelScheduledNotificationAsync,
);

const draft = (
    over: Partial<UiBookmark> = {},
): UiBookmark => ({
    id: 'local-1',
    url: 'https://example.com/reminder',
    title: 'Reminder test',
    alias: null,
    thumbnailUrl: null,
    source: 'web',
    status: 'UNREAD',
    remindAt: null,
    tags: [],
    createdAt: 1,
    contentType: 'ARTICLE',
    ...over,
});

async function setup() {
    const db = createTestDb();

    await runMigrations(db);

    let seq = 0;

    const repo = new SqliteBookmarkRepository({
        db: () => db,

        newId: () => `id-${++seq}`,

        files: {
            save: async () => 'file:///app/copy',
            remove: async () => undefined,
        },

        fetchMetadata: async (url) => ({
            url,
            title: 'From server',
            thumbnailUrl: null,
            source: 'web',
        }),
    });

    const store = createBookmarksStore({
        repo,

        beforeRemove: async (id) => {
            await cancelNotification(id);
        },
    });

    const onReminderSet = jest.fn();

    const reminders = createReminderService({
        persistence: {
            get: (id) => repo.get(id),

            setReminder: (id, remindAt) =>
                store.getState().setReminder(
                    id,
                    remindAt,
                ),
        },

        requestPermission: async () => true,

        onReminderSet,
    });

    const bindings = createCoreBindings(
        store,
        reminders,
    );

    const library = new LibraryStore(
        bindings,
        'api-first',
    );

    await library.load();

    return {
        repo,
        store,
        reminders,
        library,
        onReminderSet,
    };
}

describe('Reminder Core Integration', () => {
    beforeEach(() => {
        jest.clearAllMocks();

        schedule.mockResolvedValue(
            'scheduled-notification',
        );

        cancel.mockResolvedValue(undefined);
    });

    // CI-01
    test('creates a bookmark and schedules its reminder', async () => {
        const {
            repo,
            library,
            onReminderSet,
        } = await setup();

        const remindAt = Date.now() + 600_000;

        const bookmark =
            await library.createBookmark(
                draft({ remindAt }),
            );

        await repo.whenIdle();

        expect(
            await repo.get(bookmark.id),
        ).toMatchObject({
            id: bookmark.id,
            remindAt,
        });

        expect(schedule)
            .toHaveBeenCalledTimes(1);

        expect(schedule)
            .toHaveBeenCalledWith(
                expect.objectContaining({
                    identifier:
                        getReminderIdentifier(
                            bookmark.id,
                        ),

                    content:
                        expect.objectContaining({
                            data: {
                                type: 'bookmark_reminder',
                                bookmarkId: bookmark.id,
                            },
                        }),

                    trigger:
                        expect.objectContaining({
                            date: new Date(remindAt),
                        }),
                }),
            );

        expect(
            library.getSnapshot().bookmarks.data,
        ).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    id: bookmark.id,
                    remindAt,
                }),
            ]),
        );

        expect(onReminderSet)
            .toHaveBeenCalledTimes(1);
    });

    // CI-02
    test('updates the reminder and replaces its notification', async () => {
        const {
            repo,
            library,
            onReminderSet,
        } = await setup();

        const oldTime = Date.now() + 600_000;
        const newTime = oldTime + 600_000;

        const { id } =
            await library.createBookmark(
                draft({ remindAt: oldTime }),
            );

        await repo.whenIdle();

        jest.clearAllMocks();

        await library.update(id, {
            remindAt: newTime,
        });

        expect(cancel)
            .toHaveBeenCalledWith(
                getReminderIdentifier(id),
            );

        expect(schedule)
            .toHaveBeenCalledTimes(1);

        expect(schedule)
            .toHaveBeenCalledWith(
                expect.objectContaining({
                    identifier:
                        getReminderIdentifier(id),

                    trigger:
                        expect.objectContaining({
                            date: new Date(newTime),
                        }),
                }),
            );

        expect(
            await repo.get(id),
        ).toMatchObject({
            remindAt: newTime,
        });

        expect(onReminderSet)
            .toHaveBeenCalledTimes(1);
    });

    // CI-03
    test('cancels reminders and removes notifications when deleting bookmarks', async () => {
        const {
            repo,
            library,
        } = await setup();

        const remindAt = Date.now() + 600_000;

        const { id } =
            await library.createBookmark(
                draft({ remindAt }),
            );

        await repo.whenIdle();

        jest.clearAllMocks();

        // Cancel the reminder.
        await library.update(id, {
            remindAt: null,
        });

        expect(cancel)
            .toHaveBeenCalledWith(
                getReminderIdentifier(id),
            );

        expect(
            await repo.get(id),
        ).toMatchObject({
            remindAt: null,
        });

        expect(schedule)
            .not.toHaveBeenCalled();

        // Schedule another reminder.
        await library.update(id, {
            remindAt: remindAt + 600_000,
        });

        jest.clearAllMocks();

        // Delete the bookmark with an active reminder.
        await library.removeBookmark(id);

        expect(cancel)
            .toHaveBeenCalledWith(
                getReminderIdentifier(id),
            );

        expect(
            await repo.get(id),
        ).toBeNull();

        expect(
            library.getSnapshot().bookmarks.data,
        ).toEqual([]);
    });

    // CI-04
    test('rolls back bookmark creation when scheduling fails', async () => {
        const {
            repo,
            library,
            onReminderSet,
        } = await setup();

        schedule.mockRejectedValueOnce(
            new Error('Scheduling failed'),
        );

        await expect(
            library.createBookmark(
                draft({
                    remindAt:
                        Date.now() + 600_000,
                }),
            ),
        ).rejects.toThrow();

        await repo.whenIdle();

        expect(
            await repo.list(),
        ).toEqual([]);

        expect(
            library.getSnapshot().bookmarks.data,
        ).toEqual([]);

        expect(cancel)
            .toHaveBeenCalledWith(
                getReminderIdentifier('id-1'),
            );

        expect(onReminderSet)
            .not.toHaveBeenCalled();
    });
});
import type { Bookmark } from '../../src/domain/types';

import {
    BookmarkNotFoundError,
} from '../../src/domain/errors';

import {
    createReminderService,
    InvalidReminderTimeError,
    ReminderPermissionError,
} from '../../src/reminder/reminderService';

import {
    reportError,
} from '../../src/analytics/crashReporter';

jest.mock('../../src/analytics/crashReporter', () => ({
    reportError: jest.fn(),
}));

const ID = 'bookmark-1';

const NOW = 1_800_000_000_000;
const OLD_TIME = NOW + 60_000;
const NEW_TIME = NOW + 120_000;

// Notification text built from the fixture bookmark below (title, source web, no tags).
const CONTENT = { title: 'Example bookmark', body: 'Đến giờ xem lại · Web' };

/**
 * Create an isolated test environment.
 */
function createFixture(
    initialReminder: number | null = null,
) {
    let bookmark: Bookmark | null = {
        id: ID,
        url: 'https://example.com',
        title: 'Example bookmark',
        alias: null,
        thumbnailUrl: null,
        source: 'web',
        status: 'UNREAD',
        metadataStatus: 'DONE',
        remindAt: initialReminder,
        tags: [],
        createdAt: NOW,
        updatedAt: NOW,
    };

    const persistence = {
        get: jest.fn(
            async (_id: string): Promise<Bookmark | null> =>
                bookmark ? { ...bookmark } : null,
        ),

        setReminder: jest.fn(
            async (
                _id: string,
                remindAt: number | null,
            ): Promise<void> => {
                if (bookmark) {
                    bookmark = {
                        ...bookmark,
                        remindAt,
                    };
                }
            },
        ),
    };

    const requestPermission = jest.fn(
        async () => true,
    );

    const schedule = jest.fn(
        async (
            _id: string,
            _remindAt: number,
        ) => 'notification-id',
    );

    const cancel = jest.fn(
        async (_id: string): Promise<void> => {},
    );

    const onReminderSet = jest.fn();

    const service = createReminderService({
        persistence,
        requestPermission,
        schedule,
        cancel,
        now: () => NOW,
        onReminderSet,
    });

    return {
        service,
        persistence,
        requestPermission,
        schedule,
        cancel,
        onReminderSet,
    };
}

describe('Reminder Service', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // RS-01
    test('creates a valid reminder', async () => {
        const f = createFixture();

        await f.service.setBookmarkReminder(
            ID,
            NEW_TIME,
        );

        expect(f.cancel)
            .toHaveBeenCalledWith(ID);

        expect(f.schedule)
            .toHaveBeenCalledWith(ID, NEW_TIME, CONTENT);

        expect(f.persistence.setReminder)
            .toHaveBeenCalledWith(ID, NEW_TIME);

        await expect(
            f.service.getBookmarkReminder(ID),
        ).resolves.toBe(NEW_TIME);
    });

    // RS-02
    test('rejects a reminder in the past', async () => {
        const f = createFixture();

        await expect(
            f.service.setBookmarkReminder(
                ID,
                NOW - 1,
            ),
        ).rejects.toThrow(
            InvalidReminderTimeError,
        );

        expect(f.schedule)
            .not.toHaveBeenCalled();

        expect(f.persistence.setReminder)
            .not.toHaveBeenCalled();
    });

    // RS-03
    test.each([NaN, Infinity])(
        'rejects invalid timestamp %s',
        async (timestamp) => {
            const f = createFixture();

            await expect(
                f.service.setBookmarkReminder(
                    ID,
                    timestamp,
                ),
            ).rejects.toThrow(
                InvalidReminderTimeError,
            );

            expect(f.schedule)
                .not.toHaveBeenCalled();
        },
    );

    // RS-04
    test('rejects a missing bookmark', async () => {
        const f = createFixture();

        f.persistence.get.mockResolvedValue(null);

        await expect(
            f.service.setBookmarkReminder(
                'missing',
                NEW_TIME,
            ),
        ).rejects.toThrow(
            BookmarkNotFoundError,
        );

        expect(f.requestPermission)
            .not.toHaveBeenCalled();

        expect(f.schedule)
            .not.toHaveBeenCalled();
    });

    // RS-05
    test('rejects when permission is denied', async () => {
        const f = createFixture();

        f.requestPermission.mockResolvedValue(false);

        await expect(
            f.service.setBookmarkReminder(
                ID,
                NEW_TIME,
            ),
        ).rejects.toThrow(
            ReminderPermissionError,
        );

        expect(f.cancel)
            .not.toHaveBeenCalled();

        expect(f.schedule)
            .not.toHaveBeenCalled();

        expect(f.persistence.setReminder)
            .not.toHaveBeenCalled();

        expect(f.onReminderSet)
            .not.toHaveBeenCalled();
    });

    // RS-06
    test('replaces an existing reminder', async () => {
        const f = createFixture(OLD_TIME);

        await f.service.setBookmarkReminder(
            ID,
            NEW_TIME,
        );

        expect(f.cancel)
            .toHaveBeenCalledTimes(1);

        expect(f.schedule)
            .toHaveBeenCalledTimes(1);

        expect(f.schedule)
            .toHaveBeenCalledWith(ID, NEW_TIME, CONTENT);

        expect(
            f.cancel.mock.invocationCallOrder[0],
        ).toBeLessThan(
            f.schedule.mock.invocationCallOrder[0],
        );

        await expect(
            f.service.getBookmarkReminder(ID),
        ).resolves.toBe(NEW_TIME);
    });

    // RS-07
    test('restores the old reminder when scheduling fails', async () => {
        const f = createFixture(OLD_TIME);

        f.schedule.mockRejectedValueOnce(
            new Error('Schedule failed'),
        );

        await expect(
            f.service.setBookmarkReminder(
                ID,
                NEW_TIME,
            ),
        ).rejects.toThrow('Schedule failed');

        expect(f.schedule)
            .toHaveBeenNthCalledWith(
                1,
                ID,
                NEW_TIME,
                CONTENT,
            );

        expect(f.schedule)
            .toHaveBeenNthCalledWith(
                2,
                ID,
                OLD_TIME,
                CONTENT,
            );

        expect(f.persistence.setReminder)
            .not.toHaveBeenCalled();

        expect(reportError)
            .toHaveBeenCalledWith(
                'reminder',
                'operation_failed',
            );

        expect(f.onReminderSet)
            .not.toHaveBeenCalled();
    });

    // RS-08
    test('rolls back when persistence fails', async () => {
        const f = createFixture(OLD_TIME);

        f.persistence.setReminder
            .mockRejectedValueOnce(
                new Error('Database failed'),
            );

        await expect(
            f.service.setBookmarkReminder(
                ID,
                NEW_TIME,
            ),
        ).rejects.toThrow('Database failed');

        expect(f.cancel)
            .toHaveBeenCalledTimes(2);

        expect(f.schedule)
            .toHaveBeenNthCalledWith(
                1,
                ID,
                NEW_TIME,
                CONTENT,
            );

        expect(f.schedule)
            .toHaveBeenNthCalledWith(
                2,
                ID,
                OLD_TIME,
                CONTENT,
            );

        await expect(
            f.service.getBookmarkReminder(ID),
        ).resolves.toBe(OLD_TIME);

        expect(f.onReminderSet)
            .not.toHaveBeenCalled();
    });

    // RS-09
    test('cancels an existing reminder', async () => {
        const f = createFixture(OLD_TIME);

        await f.service.cancelBookmarkReminder(ID);

        expect(f.cancel)
            .toHaveBeenCalledWith(ID);

        expect(f.persistence.setReminder)
            .toHaveBeenCalledWith(ID, null);

        await expect(
            f.service.getBookmarkReminder(ID),
        ).resolves.toBeNull();

        expect(f.schedule)
            .not.toHaveBeenCalled();
    });

    // RS-10
    test('restores reminder when cancellation fails', async () => {
        const f = createFixture(OLD_TIME);

        f.cancel.mockRejectedValueOnce(
            new Error('Cancellation failed'),
        );

        await expect(
            f.service.cancelBookmarkReminder(ID),
        ).rejects.toThrow(
            'Cancellation failed',
        );

        expect(f.cancel)
            .toHaveBeenCalledTimes(2);

        expect(f.schedule)
            .toHaveBeenCalledWith(ID, OLD_TIME, CONTENT);

        expect(f.persistence.setReminder)
            .not.toHaveBeenCalled();

        await expect(
            f.service.getBookmarkReminder(ID),
        ).resolves.toBe(OLD_TIME);
    });

    // RS-11
    test('rejects concurrent writes to the same reminder', async () => {
        const f = createFixture();

        const firstOperation =
            f.service.setBookmarkReminder(
                ID,
                NEW_TIME,
            );

        await expect(
            f.service.setBookmarkReminder(
                ID,
                NEW_TIME + 60_000,
            ),
        ).rejects.toThrow(
            'Reminder operation in progress',
        );

        await firstOperation;

        expect(f.schedule)
            .toHaveBeenCalledTimes(1);

        expect(f.persistence.setReminder)
            .toHaveBeenCalledTimes(1);
    });

    // RS-12
    test('does not fail when analytics throws', async () => {
        const f = createFixture();

        f.onReminderSet.mockImplementation(() => {
            throw new Error('Analytics failed');
        });

        await expect(
            f.service.setBookmarkReminder(
                ID,
                NEW_TIME,
            ),
        ).resolves.toBeUndefined();

        await expect(
            f.service.getBookmarkReminder(ID),
        ).resolves.toBe(NEW_TIME);
    });

    // RS-13
    test('returns the stored reminder timestamp', async () => {
        const f = createFixture(OLD_TIME);

        await expect(
            f.service.getBookmarkReminder(ID),
        ).resolves.toBe(OLD_TIME);

        expect(f.persistence.get)
            .toHaveBeenCalledWith(ID);
    });

    // RS-14
    test('tracks a successful reminder exactly once', async () => {
        const f = createFixture();

        await f.service.setBookmarkReminder(
            ID,
            NEW_TIME,
        );

        expect(f.onReminderSet)
            .toHaveBeenCalledTimes(1);

        expect(
            f.persistence.setReminder
                .mock.invocationCallOrder[0],
        ).toBeLessThan(
            f.onReminderSet
                .mock.invocationCallOrder[0],
        );
    });
});
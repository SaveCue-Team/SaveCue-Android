import * as Notifications from 'expo-notifications';

import {
    cancelNotification,
    getReminderIdentifier,
    getScheduledNotifications,
    scheduleNotification,
    setupNotificationHandler,
} from '../../src/reminder/notificationService';

import {
    REMINDER_CHANNEL_ID,
} from '../../src/reminder/permissions';

const NOW = 1_800_000_000_000;
const FUTURE = NOW + 60_000;

describe('Notification Service', () => {
    beforeEach(() => {
        jest.clearAllMocks();

        jest.spyOn(Date, 'now')
            .mockReturnValue(NOW);

        jest.mocked(
            Notifications.scheduleNotificationAsync,
        ).mockResolvedValue('scheduled-id');
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('generates a deterministic reminder identifier', () => {
        expect(
            getReminderIdentifier('bookmark-1'),
        ).toBe('savecue-reminder-bookmark-1');

        expect(
            getReminderIdentifier('bookmark-1'),
        ).not.toBe(
            getReminderIdentifier('bookmark-2'),
        );
    });

    test('configures foreground notification behavior', async () => {
        setupNotificationHandler();

        expect(
            Notifications.setNotificationHandler,
        ).toHaveBeenCalledTimes(1);

        const handler = jest.mocked(
            Notifications.setNotificationHandler,
        ).mock.calls[0][0];

        expect(handler).toBeDefined();

        const behavior =
            await handler!.handleNotification(
                {} as Notifications.Notification,
            );

        expect(behavior).toEqual({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
        });
    });

    test('schedules a valid bookmark reminder', async () => {
        await expect(
            scheduleNotification(
                'bookmark-1',
                FUTURE,
            ),
        ).resolves.toBe('scheduled-id');

        expect(
            Notifications.scheduleNotificationAsync,
        ).toHaveBeenCalledWith({
            identifier:
                'savecue-reminder-bookmark-1',

            content: {
                title: 'SaveCue Reminder',

                body:
                    'It is time to revisit your saved content.',

                sound: 'default',

                data: {
                    type: 'bookmark_reminder',
                    bookmarkId: 'bookmark-1',
                },
            },

            trigger: {
                type:
                    Notifications.SchedulableTriggerInputTypes.DATE,

                date: new Date(FUTURE),

                channelId: REMINDER_CHANNEL_ID,
            },
        });
    });

    test('rejects an empty bookmark ID', async () => {
        await expect(
            scheduleNotification('   ', FUTURE),
        ).rejects.toThrow('Invalid bookmark ID');

        expect(
            Notifications.scheduleNotificationAsync,
        ).not.toHaveBeenCalled();
    });

    test.each([
        NOW,
        NOW - 1,
        NaN,
        Infinity,
    ])(
        'rejects invalid reminder timestamp %s',
        async (remindAt) => {
            await expect(
                scheduleNotification(
                    'bookmark-1',
                    remindAt,
                ),
            ).rejects.toThrow(
                'Reminder time must be in the future',
            );

            expect(
                Notifications.scheduleNotificationAsync,
            ).not.toHaveBeenCalled();
        },
    );

    test('cancels the correct notification', async () => {
        await cancelNotification('bookmark-1');

        expect(
            Notifications.cancelScheduledNotificationAsync,
        ).toHaveBeenCalledWith(
            'savecue-reminder-bookmark-1',
        );
    });

    test('returns only SaveCue reminder notifications', async () => {
        const scheduled = [
            {
                identifier:
                    'savecue-reminder-bookmark-1',
            },
            {
                identifier: 'other-notification',
            },
            {
                identifier:
                    'savecue-reminder-bookmark-2',
            },
        ] as Notifications.NotificationRequest[];

        jest.mocked(
            Notifications.getAllScheduledNotificationsAsync,
        ).mockResolvedValue(scheduled);

        const result =
            await getScheduledNotifications();

        expect(
            result.map(item => item.identifier),
        ).toEqual([
            'savecue-reminder-bookmark-1',
            'savecue-reminder-bookmark-2',
        ]);
    });
});
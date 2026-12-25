import * as Notifications from 'expo-notifications';

import {
    buildReminderContent,
    cancelNotification,
    dismissDeliveredNotification,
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
                title: 'Đến giờ xem lại',

                body:
                    'Bạn có một nội dung đã lưu cần xem lại.',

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

    test('dismisses the delivered notification of the bookmark', async () => {
        await dismissDeliveredNotification('bookmark-1');

        expect(
            Notifications.dismissNotificationAsync,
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
describe('buildReminderContent', () => {
    const base = {
        alias: null,
        title: null,
        url: 'https://www.youtube.com/watch?v=abc',
        source: 'youtube' as const,
        tags: [] as string[],
    };

    it('uses the alias first, then source and up to two tags', () => {
        expect(
            buildReminderContent({
                ...base,
                alias: '  Học React Native  ',
                title: 'React Native Tutorial',
                tags: ['học-tập', 'mobile', 'extra'],
            }),
        ).toEqual({
            title: 'Học React Native',
            body: 'Đến giờ xem lại · YouTube · #học-tập · #mobile',
        });
    });

    it('falls back to the title, then the file name, then "Bookmark <source>"', () => {
        expect(buildReminderContent({ ...base, title: 'Video' }).title).toBe('Video');

        expect(
            buildReminderContent({
                ...base,
                url: '',
                source: 'device',
                file: { uri: 'file:///x.pdf', name: 'bai-giang.pdf', mimeType: 'application/pdf', kind: 'DOCUMENT' },
            }),
        ).toEqual({ title: 'bai-giang.pdf', body: 'Đến giờ xem lại · Tệp trên máy' });

        expect(buildReminderContent(base).title).toBe('Bookmark YouTube');
        expect(buildReminderContent({ ...base, url: 'https://www.facebook.com/share/v/a', source: 'facebook' }).title).toBe('Bookmark Facebook');

        expect(buildReminderContent({ ...base, url: '' }).title).toBe('Nội dung đã lưu');
    });

    it('shortens long titles', () => {
        const { title } = buildReminderContent({ ...base, title: 'a'.repeat(200) });

        expect(Array.from(title)).toHaveLength(80);
        expect(title.endsWith('…')).toBe(true);
    });

    it('passes the content to the scheduled notification', async () => {
        const content = { title: 'Học React Native', body: 'Đến giờ xem lại · YouTube' };

        await scheduleNotification('bookmark-1', Date.now() + 60_000, content);

        expect(Notifications.scheduleNotificationAsync).toHaveBeenLastCalledWith(
            expect.objectContaining({
                content: expect.objectContaining(content),
            }),
        );
    });
});

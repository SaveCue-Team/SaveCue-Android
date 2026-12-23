import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Platform } from 'react-native';
import { trackNotificationPermission } from '../../src/analytics/reminderAnalytics';

import {
    hasNotificationPermission,
    REMINDER_CHANNEL_ID,
    requestNotificationPermission,
    setupNotificationChannel,
} from '../../src/reminder/permissions';

jest.mock('../../src/analytics/reminderAnalytics', () => ({
    trackNotificationPermission: jest.fn(),
}));

const getPermissions = jest.mocked(
    Notifications.getPermissionsAsync,
);

const requestPermissions = jest.mocked(
    Notifications.requestPermissionsAsync,
);

function permission(
    granted: boolean,
    canAskAgain = true,
): Notifications.NotificationPermissionsStatus {
    return {
        granted,
        canAskAgain,
        expires: 'never',
        status: granted
            ? 'granted'
            : 'denied',
    } as Notifications.NotificationPermissionsStatus;
}

describe('Notification Permissions', () => {
    beforeEach(() => {
        jest.clearAllMocks();

        getPermissions.mockResolvedValue(
            permission(true),
        );

        requestPermissions.mockResolvedValue(
            permission(true),
        );
    });

    test('creates the Android notification channel', async () => {
        const platform = jest.replaceProperty(
            Platform,
            'OS',
            'android',
        );

        try {
            await setupNotificationChannel();

            expect(
                Notifications.setNotificationChannelAsync,
            ).toHaveBeenCalledWith(
                REMINDER_CHANNEL_ID,
                expect.objectContaining({
                    name: 'Bookmark Reminders',
                    importance: AndroidImportance.HIGH,
                    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
                }),
            );
        } finally {
            platform.restore();
        }
    });

    test('returns the current permission status', async () => {
        getPermissions.mockResolvedValue(
            permission(false),
        );

        await expect(
            hasNotificationPermission(),
        ).resolves.toBe(false);

        getPermissions.mockResolvedValue(
            permission(true),
        );

        await expect(
            hasNotificationPermission(),
        ).resolves.toBe(true);
    });

    test('does not request permission again when granted', async () => {
        await expect(
            requestNotificationPermission(),
        ).resolves.toBe(true);

        expect(
            requestPermissions,
        ).not.toHaveBeenCalled();

        expect(
            trackNotificationPermission,
        ).not.toHaveBeenCalled();
    });

    test('returns false when permission cannot be requested again', async () => {
        getPermissions.mockResolvedValue(
            permission(false, false),
        );

        await expect(
            requestNotificationPermission(),
        ).resolves.toBe(false);

        expect(
            requestPermissions,
        ).not.toHaveBeenCalled();
    });

    test.each([true, false])(
        'requests permission and tracks granted=%s',
        async (granted) => {
            getPermissions.mockResolvedValue(
                permission(false),
            );

            requestPermissions.mockResolvedValue(
                permission(granted),
            );

            await expect(
                requestNotificationPermission(),
            ).resolves.toBe(granted);

            expect(
                requestPermissions,
            ).toHaveBeenCalledTimes(1);

            expect(
                trackNotificationPermission,
            ).toHaveBeenCalledWith(granted);
        },
    );
});

import * as Notifications from 'expo-notifications';

import {
    handleNotificationResponse,
    registerNotificationResponseHandler,
} from '../../src/reminder/notificationHandler';

import {
    useReminderNavigation,
} from '../../src/reminder/navigationStore';

import {
    reportError,
} from '../../src/analytics/crashReporter';

jest.mock('../../src/analytics/crashReporter', () => ({
    reportError: jest.fn(),
}));

let sequence = 0;

function createResponse(
    data: Record<string, unknown> = {
        type: 'bookmark_reminder',
        bookmarkId: 'bookmark-1',
    },
    actionIdentifier =
        Notifications.DEFAULT_ACTION_IDENTIFIER,
): Notifications.NotificationResponse {
    sequence += 1;

    return {
        actionIdentifier,

        notification: {
            date: 1_800_000_000_000 + sequence,

            request: {
                identifier: `savecue-reminder-${sequence}`,

                content: {
                    data,
                },

                trigger: null,
            },
        },
    } as Notifications.NotificationResponse;
}

describe('Notification Handler', () => {
    beforeEach(() => {
        jest.clearAllMocks();

        useReminderNavigation.setState({
            pending: null,
        });

        jest.mocked(
            Notifications.getLastNotificationResponse,
        ).mockReturnValue(null);
    });

    // NH-01
    test('accepts a valid bookmark reminder', () => {
        const response = createResponse();

        expect(
            handleNotificationResponse(response),
        ).toBe(true);

        expect(
            useReminderNavigation.getState().pending,
        ).toEqual({
            bookmarkId: 'bookmark-1',

            responseKey:
                `${response.notification.request.identifier}:` +
                `${response.notification.date}`,
        });
    });

    // NH-02
    test('ignores non-default notification actions', () => {
        const response = createResponse(
            {
                type: 'bookmark_reminder',
                bookmarkId: 'bookmark-1',
            },
            'custom-action',
        );

        expect(
            handleNotificationResponse(response),
        ).toBe(false);

        expect(
            useReminderNavigation.getState().pending,
        ).toBeNull();
    });

    // NH-03
    test('ignores unrelated notification types', () => {
        const response = createResponse({
            type: 'other_notification',
            bookmarkId: 'bookmark-1',
        });

        expect(
            handleNotificationResponse(response),
        ).toBe(false);

        expect(
            useReminderNavigation.getState().pending,
        ).toBeNull();
    });

    // NH-04
    test.each([
        undefined,
        null,
        '',
        '   ',
        123,
    ])(
        'rejects invalid bookmark ID: %s',
        (bookmarkId) => {
            const response = createResponse({
                type: 'bookmark_reminder',
                bookmarkId,
            });

            expect(
                handleNotificationResponse(response),
            ).toBe(false);

            expect(
                useReminderNavigation.getState().pending,
            ).toBeNull();
        },
    );

    // NH-05
    test('does not process the same response twice', () => {
        const response = createResponse();

        expect(
            handleNotificationResponse(response),
        ).toBe(true);

        const pending =
            useReminderNavigation.getState().pending!;

        useReminderNavigation
            .getState()
            .consume(pending.responseKey);

        expect(
            handleNotificationResponse(response),
        ).toBe(true);

        expect(
            useReminderNavigation.getState().pending,
        ).toBeNull();
    });

    // NH-06
    test('processes a cold-start notification', () => {
        const response = createResponse();

        jest.mocked(
            Notifications.getLastNotificationResponse,
        ).mockReturnValue(response);

        const cleanup =
            registerNotificationResponseHandler();

        try {
            expect(
                useReminderNavigation.getState().pending,
            ).toMatchObject({
                bookmarkId: 'bookmark-1',
            });

            expect(
                Notifications.clearLastNotificationResponse,
            ).toHaveBeenCalledTimes(1);
        } finally {
            cleanup();
        }
    });

    // NH-07
    test('processes a warm-start notification', () => {
        const response = createResponse();

        const cleanup =
            registerNotificationResponseHandler();

        try {
            const listener = jest.mocked(
                Notifications.addNotificationResponseReceivedListener,
            ).mock.calls[0][0];

            listener(response);

            expect(
                useReminderNavigation.getState().pending,
            ).toMatchObject({
                bookmarkId: 'bookmark-1',
            });
        } finally {
            cleanup();
        }
    });

    // NH-08
    test('removes the listener during cleanup', () => {
        const remove = jest.fn();

        jest.mocked(
            Notifications.addNotificationResponseReceivedListener,
        ).mockReturnValueOnce({
            remove,
        });

        const cleanup =
            registerNotificationResponseHandler();

        cleanup();

        expect(remove).toHaveBeenCalledTimes(1);
    });

    // NH-09
    test('reports cold-start notification errors', () => {
        jest.mocked(
            Notifications.getLastNotificationResponse,
        ).mockImplementationOnce(() => {
            throw new Error('Notification API failed');
        });

        const cleanup =
            registerNotificationResponseHandler();

        try {
            expect(reportError)
                .toHaveBeenCalledWith(
                    'navigation',
                    'operation_failed',
                );

            expect(
                useReminderNavigation.getState().pending,
            ).toBeNull();
        } finally {
            cleanup();
        }
    });
});
import * as Notifications from 'expo-notifications';

import { reportError } from '../analytics/crashReporter';
import { useReminderNavigation } from './navigationStore';

const handledResponses = new Set<string>();

export function handleNotificationResponse(
    response: Notifications.NotificationResponse,
): boolean {
    if (
        response.actionIdentifier !==
        Notifications.DEFAULT_ACTION_IDENTIFIER
    ) {
        return false;
    }

    const notification = response.notification;
    const request = notification.request;
    const data = request.content.data;

    if (data?.type !== 'bookmark_reminder') {
        return false;
    }

    const bookmarkId = data.bookmarkId;

    if (
        typeof bookmarkId !== 'string' ||
        bookmarkId.trim().length === 0
    ) {
        return false;
    }

    const responseKey =
        `${request.identifier}:${notification.date}`;

    if (handledResponses.has(responseKey)) {
        return true;
    }

    handledResponses.add(responseKey);

    useReminderNavigation.getState().requestOpen({
        bookmarkId,
        responseKey,
    });

    return true;
}

function processResponse(
    response: Notifications.NotificationResponse,
): void {
    try {
        const handled =
            handleNotificationResponse(response);

        if (handled) {
            const last =
                Notifications.getLastNotificationResponse();

            if (
                last?.notification.request.identifier ===
                    response.notification.request.identifier &&
                last.notification.date ===
                    response.notification.date
            ) {
                Notifications.clearLastNotificationResponse();
            }
        }
    } catch {
        void reportError(
            'navigation',
            'operation_failed',
        );
    }
}

export function registerNotificationResponseHandler():
    () => void {
    // Warm start / foreground.
    const subscription =
        Notifications.addNotificationResponseReceivedListener(
            processResponse,
        );

    // Cold start.
    try {
        const lastResponse =
            Notifications.getLastNotificationResponse();

        if (lastResponse) {
            processResponse(lastResponse);
        }
    } catch {
        void reportError(
            'navigation',
            'operation_failed',
        );
    }

    return () => {
        subscription.remove();
    };
}
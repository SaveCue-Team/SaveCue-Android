import * as Notifications from 'expo-notifications';

import { REMINDER_CHANNEL_ID } from './permissions';

const REMINDER_PREFIX = 'savecue-reminder-';

/**
 * Generate a deterministic notification identifier.
 */
export function getReminderIdentifier(
  bookmarkId: string,
): string {
  return `${REMINDER_PREFIX}${bookmarkId}`;
}

/**
 * Configure notification behavior in foreground.
 */
export function setupNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Schedule a local bookmark reminder.
 */
export async function scheduleNotification(
  bookmarkId: string,
  remindAt: number,
): Promise<string> {
  if (!bookmarkId.trim()) {
    throw new Error('Invalid bookmark ID');
  }

  if (!Number.isFinite(remindAt) || remindAt <= Date.now()) {
    throw new Error('Reminder time must be in the future');
  }

  const identifier = getReminderIdentifier(bookmarkId);

  return Notifications.scheduleNotificationAsync({
    identifier,

    content: {
      title: 'SaveCue Reminder',
      body: 'It is time to revisit your saved content.',
      sound: 'default',

      data: {
        type: 'bookmark_reminder',
        bookmarkId,
      },
    },

    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(remindAt),
      channelId: REMINDER_CHANNEL_ID,
    },
  });
}

/**
 * Cancel a pending bookmark reminder.
 */
export async function cancelNotification(
  bookmarkId: string,
): Promise<void> {
  const identifier = getReminderIdentifier(bookmarkId);

  await Notifications.cancelScheduledNotificationAsync(
    identifier,
  );
}

/**
 * Return all scheduled SaveCue bookmark reminders.
 */
export async function getScheduledNotifications() {
  const notifications =
    await Notifications.getAllScheduledNotificationsAsync();

  return notifications.filter((notification) =>
    notification.identifier.startsWith(REMINDER_PREFIX),
  );
}
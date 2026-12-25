import * as Notifications from 'expo-notifications';

import type { Bookmark, Source } from '../domain/types';
import { REMINDER_CHANNEL_ID } from './permissions';

const REMINDER_PREFIX = 'savecue-reminder-';

export interface ReminderContent {
  title: string;
  body: string;
}

export const DEFAULT_REMINDER_CONTENT: ReminderContent = {
  title: 'Đến giờ xem lại',
  body: 'Bạn có một nội dung đã lưu cần xem lại.',
};

const MAX_TITLE_LENGTH = 80;
const MAX_TAGS = 2;

const SOURCE_LABELS: Record<Source, string> = {
  youtube: 'YouTube',
  tiktok: 'TikTok',
  facebook: 'Facebook',
  web: 'Web',
  device: 'Tệp trên máy',
};

function hostOf(url: string): string | null {
  // RN's URL is incomplete (see src/domain/urlParser.ts); a host is all we need here.
  const match = /^[a-z][a-z0-9+.-]*:\/\/(?:www\.)?([^/?#:]+)/i.exec(url.trim());
  return match ? match[1] : null;
}

function truncate(text: string, max: number): string {
  const chars = Array.from(text);
  return chars.length <= max ? text : `${chars.slice(0, max - 1).join('').trimEnd()}…`;
}

/**
 * Notification text for one bookmark: its alias (or title, file name, host) as the title,
 * then "Đến giờ xem lại · <source> · #tag". Built when the reminder is scheduled, so a later
 * rename shows up only after the reminder is set again.
 */
export function buildReminderContent(
  bookmark: Pick<Bookmark, 'alias' | 'title' | 'url' | 'source' | 'tags' | 'file'>,
): ReminderContent {
  const name =
    bookmark.alias?.trim() ||
    bookmark.title?.trim() ||
    bookmark.file?.name.trim() ||
    hostOf(bookmark.url) ||
    'Nội dung đã lưu';

  const details = [
    'Đến giờ xem lại',
    SOURCE_LABELS[bookmark.source],
    ...bookmark.tags.slice(0, MAX_TAGS).map((tag) => `#${tag}`),
  ];

  return {
    title: truncate(name, MAX_TITLE_LENGTH),
    body: details.join(' · '),
  };
}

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
  content: ReminderContent = DEFAULT_REMINDER_CONTENT,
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
      title: content.title,
      body: content.body,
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
 * Remove a reminder that is already shown in the status bar.
 * cancelNotification() only stops reminders that have not fired yet.
 */
export async function dismissDeliveredNotification(
  bookmarkId: string,
): Promise<void> {
  await Notifications.dismissNotificationAsync(
    getReminderIdentifier(bookmarkId),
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
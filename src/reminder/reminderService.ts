
import { BookmarkNotFoundError } from '../domain/errors';
import type { Bookmark } from '../domain/types';

import { reportError } from '../analytics/crashReporter';
import { trackReminderSet } from '../analytics/reminderAnalytics';

import {
    buildReminderContent,
    cancelNotification,
    scheduleNotification,
    type ReminderContent,
} from './notificationService';
import { requestNotificationPermission } from './permissions';

export class ReminderPermissionError extends Error {
  constructor() {
    super('Notification permission was not granted');
    this.name = 'ReminderPermissionError';
  }
}

export class InvalidReminderTimeError extends Error {
  constructor() {
    super('Reminder time must be in the future');
    this.name = 'InvalidReminderTimeError';
  }
}

/**
 * Persistence operations required by Reminder Service.
 */
export interface ReminderPersistence {
  get(id: string): Promise<Bookmark | null>;

  setReminder(
    id: string,
    remindAt: number | null,
  ): Promise<void>;
}

/**
 * Injectable dependencies for unit testing.
 */
export interface ReminderServiceDeps {
  persistence: ReminderPersistence;

  requestPermission?: () => Promise<boolean>;

  schedule?: (
    id: string,
    remindAt: number,
    content?: ReminderContent,
  ) => Promise<string>;

  cancel?: (id: string) => Promise<void>;

  now?: () => number;

  onReminderSet?: () => void;
}

export function createReminderService(
  deps: ReminderServiceDeps,
) {
  const persistence = deps.persistence;

  const requestPermission =
    deps.requestPermission ??
    requestNotificationPermission;

  const schedule =
    deps.schedule ?? scheduleNotification;

  const cancel =
    deps.cancel ?? cancelNotification;

  const now = deps.now ?? Date.now;

  const onReminderSet =
    deps.onReminderSet ?? trackReminderSet;

  const busy = new Set<string>();

  /**
   * Prevent concurrent writes to the same reminder.
   */
  async function runExclusive<T>(
    id: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    if (busy.has(id)) {
      throw new Error('Reminder operation in progress');
    }

    busy.add(id);

    try {
      return await operation();
    } finally {
      busy.delete(id);
    }
  }

  /**
   * Restore the previous notification after a failure.
   */
  async function restorePreviousReminder(
    id: string,
    previous: number | null,
    content: ReminderContent,
  ): Promise<void> {
    try {
      await cancel(id);

      if (previous !== null && previous > now()) {
        await schedule(id, previous, content);
      }
    } catch {
      void reportError('reminder', 'operation_failed');
    }
  }

  /**
   * Create or replace a bookmark reminder.
   */
  async function setBookmarkReminder(
    id: string,
    remindAt: number,
  ): Promise<void> {
    return runExclusive(id, async () => {
      if (
        !Number.isFinite(remindAt) ||
        remindAt <= now()
      ) {
        throw new InvalidReminderTimeError();
      }

      const bookmark = await persistence.get(id);

      if (!bookmark) {
        throw new BookmarkNotFoundError(id);
      }

      const granted = await requestPermission();

      if (!granted) {
        throw new ReminderPermissionError();
      }

      // Permission dialog may have taken some time.
      if (remindAt <= now()) {
        throw new InvalidReminderTimeError();
      }

      const previous = bookmark.remindAt;
      const content = buildReminderContent(bookmark);

      try {
        // Remove the old pending notification.
        await cancel(id);

        // Schedule the new notification.
        await schedule(id, remindAt, content);

        // Persist only after scheduling succeeds.
        await persistence.setReminder(id, remindAt);
      } catch (error) {
        await restorePreviousReminder(id, previous, content);

        void reportError(
          'reminder',
          'operation_failed',
        );

        throw error;
      }

      // Analytics must not affect business logic.
      try {
        onReminderSet();
      } catch {
        // Ignore telemetry failures.
      }
    });
  }

  /**
   * Cancel a bookmark reminder.
   */
  async function cancelBookmarkReminder(
    id: string,
  ): Promise<void> {
    return runExclusive(id, async () => {
      const bookmark = await persistence.get(id);

      if (!bookmark) {
        throw new BookmarkNotFoundError(id);
      }

      try {
        await cancel(id);

        await persistence.setReminder(id, null);
      } catch (error) {
        await restorePreviousReminder(
          id,
          bookmark.remindAt,
          buildReminderContent(bookmark),
        );

        void reportError(
          'reminder',
          'operation_failed',
        );

        throw error;
      }
    });
  }

  /**
   * Return the reminder timestamp stored in SQLite.
   */
  async function getBookmarkReminder(
    id: string,
  ): Promise<number | null> {
    const bookmark = await persistence.get(id);

    if (!bookmark) {
      throw new BookmarkNotFoundError(id);
    }

    return bookmark.remindAt;
  }

  return {
    setBookmarkReminder,
    cancelBookmarkReminder,
    getBookmarkReminder,
  };
}

export type ReminderService = ReturnType<
  typeof createReminderService
>;

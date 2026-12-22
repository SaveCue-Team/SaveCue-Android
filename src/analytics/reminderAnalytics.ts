import { trackEvent } from './analyticsService';

/**
 * Track a successfully scheduled reminder.
 */
export function trackReminderSet(): void {
  void trackEvent('reminder_set', {});
}

/**
 * Track a reminder notification opened by the user.
 */
export function trackReminderOpened(): void {
  void trackEvent('reminder_opened', {});
}

/**
 * Track the result of a notification permission request.
 */
export function trackNotificationPermission(
  granted: boolean,
): void {
  void trackEvent('notification_permission', {
    granted,
  });
}
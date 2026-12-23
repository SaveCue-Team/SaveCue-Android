import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';

import { Platform } from 'react-native';

import { trackNotificationPermission } from '../analytics/reminderAnalytics';

export const REMINDER_CHANNEL_ID = 'savecue-reminders';

/**
 * Create the Android notification channel.
 */
export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(
    REMINDER_CHANNEL_ID,
    {
      name: 'Bookmark Reminders',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      sound: 'default',
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    },
  );
}

/**
 * Check whether notification permission is granted.
 */
export async function hasNotificationPermission(): Promise<boolean> {
  const permission = await Notifications.getPermissionsAsync();

  return permission.granted;
}

/**
 * Request notification permission when the user
 * attempts to set a reminder.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  await setupNotificationChannel();

  const current = await Notifications.getPermissionsAsync();

  if (current.granted) {
    return true;
  }

  if (!current.canAskAgain) {
    return false;
  }

  const result = await Notifications.requestPermissionsAsync();

  trackNotificationPermission(result.granted);

  return result.granted;
}

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { trackShareResult } from '@/analytics';
import NotificationOnboarding from '@/components/notification/NotificationOnboarding';
import { reportError } from '@/analytics/crashReporter';
import { libraryStore } from '@/data/libraryStore';
import { useShareHandler } from '@/share/shareHandler';
import { useBookmarks } from '@/store/useBookmarks';

import {
    registerNotificationResponseHandler,
    setupNotificationChannel,
    setupNotificationHandler,
} from '@/reminder';

// Reminder: configure foreground notifications.
setupNotificationHandler();

export default function RootLayout() {
    // Monitoring: report every share intake result.
    useShareHandler({ onShare: trackShareResult });

    useEffect(() => {
        const unregisterNotificationResponse =
            registerNotificationResponseHandler();
        // Reminder: initialize Android notification channel.
        void setupNotificationChannel().catch(() => {
            void reportError('reminder', 'operation_failed');
        });

        // The core store also changes in the background
        // (metadata arrived): refresh the UI library.
        const unsubscribe = useBookmarks.subscribe((state, previous) => {
            if (state.items !== previous.items) {
                void libraryStore.load();
            }
        });

        // Reminders may have come due while the app
        // was in the background.
        const appState = AppState.addEventListener('change', (status) => {
            if (status === 'active') {
                void libraryStore.load();
            }
        });

        return () => {
            unsubscribe();
            appState.remove();
            unregisterNotificationResponse();
        };
    }, []);

    return (
        <>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false }} />
            <NotificationOnboarding />
        </>
    );
}
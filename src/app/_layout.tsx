import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { trackShareResult } from '@/analytics';
import { libraryStore } from '@/data/libraryStore';
import { useShareHandler } from '@/share/shareHandler';
import { useBookmarks } from '@/store/useBookmarks';

export default function RootLayout() {
    // Monitoring: report every share intake result (share_received).
    useShareHandler({ onShare: trackShareResult });

    useEffect(() => {
        // The core store also changes in the background (metadata arrived): refresh the UI library.
        const unsubscribe = useBookmarks.subscribe((state, previous) => {
            if (state.items !== previous.items) void libraryStore.load();
        });
        // Reminders may have come due while the app was in the background.
        const appState = AppState.addEventListener('change', (status) => {
            if (status === 'active') void libraryStore.load();
        });
        return () => {
            unsubscribe();
            appState.remove();
        };
    }, []);

    return (
        <>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false }} />
        </>
    );
}

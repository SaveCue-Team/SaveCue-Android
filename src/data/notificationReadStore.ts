import Storage from 'expo-sqlite/kv-store';

import type { NotificationReadStore } from './coreBindings';

const KEY = 'savecue.notifications.read';

/** Read flags in expo-sqlite's key-value store: they are UI state, not part of the bookmark schema. */
export const notificationReadStore: NotificationReadStore = {
    async load() {
        const raw = await Storage.getItem(KEY);
        if (!raw) return [];
        const value: unknown = JSON.parse(raw);
        return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
    },
    async save(ids) {
        await Storage.setItem(KEY, JSON.stringify(ids));
    },
};

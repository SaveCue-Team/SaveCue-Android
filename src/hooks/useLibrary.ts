import { useEffect, useSyncExternalStore } from 'react';
import { libraryStore } from '../data/libraryStore';

export function useLibrary() {
    const state = useSyncExternalStore(libraryStore.subscribe, libraryStore.getSnapshot, libraryStore.getSnapshot);
    useEffect(() => { void libraryStore.load(); }, []);
    return { ...state, actions: libraryStore };
}

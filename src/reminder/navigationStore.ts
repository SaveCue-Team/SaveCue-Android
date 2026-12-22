import { create } from 'zustand';

export interface ReminderNavigationRequest {
    bookmarkId: string;
    responseKey: string;
}

interface ReminderNavigationState {
    pending: ReminderNavigationRequest | null;

    requestOpen: (
        request: ReminderNavigationRequest
    ) => void;

    consume: (responseKey: string) => void;
}

export const useReminderNavigation = 
    create<ReminderNavigationState>((set) => ({
        pending: null,

        requestOpen: (request) => {
            set({ pending: request });
        },

        consume: (responseKey) => {
            set((state) => ({
                pending:
                    state.pending?.responseKey === responseKey
                        ? null
                        : state.pending,
            }));
        },
    }));
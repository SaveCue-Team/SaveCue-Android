import { useBookmarks } from '../store/useBookmarks';
import { createCoreBindings } from './coreBindings';

import { reminderService } from '../reminder/useReminder';
/** The UI's "api" source is the local Android core (SQLite), not an HTTP backend. */
export const apiBindings = createCoreBindings(
    useBookmarks,
    reminderService,
);
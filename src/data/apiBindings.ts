import { useBookmarks } from '../store/useBookmarks';
import type { ApiBindings } from './contracts';
import { createCoreBindings } from './coreBindings';

/** The UI's "api" source is the local Android core (SQLite), not an HTTP backend. */
export const apiBindings: ApiBindings = createCoreBindings(useBookmarks);

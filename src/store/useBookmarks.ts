import { initDatabase } from '../db/database';
import { bookmarkRepository } from '../repository';
import { createBookmarksStore } from './bookmarksStore';

export type { BookmarksState } from './bookmarksStore';

/**
 * The app's bookmark store. Screens use only this hook (T-04), e.g.
 *   const items = useBookmarks((s) => s.items);
 *   useEffect(() => { useBookmarks.getState().init(); }, []); // once, in app/_layout.tsx
 */
export const useBookmarks = createBookmarksStore({ repo: bookmarkRepository, ready: initDatabase });

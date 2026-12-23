import { initDatabase } from '../db/database';
import { cancelNotification } from '../reminder/notificationService';
import { bookmarkRepository } from '../repository';
import { createBookmarksStore } from './bookmarksStore';

export type { BookmarksState } from './bookmarksStore';

/**
 * The app's bookmark store.
 */
export const useBookmarks = createBookmarksStore({
  repo: bookmarkRepository,

  ready: initDatabase,

  beforeRemove: async (id) => {
    await cancelNotification(id);
  },
});
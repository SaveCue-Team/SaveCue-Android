import { initDatabase } from '../db/database';
import { cancelNotification, dismissDeliveredNotification } from '../reminder/notificationService';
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
    // A reminder already in the status bar would point to a deleted bookmark; failing to remove it must not block the delete.
    await dismissDeliveredNotification(id).catch(() => undefined);
  },
});
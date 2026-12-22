import { bookmarkRepository } from '../repository';
import { useBookmarks } from '../store/useBookmarks';

import { createReminderService } from './reminderService';

export const reminderService = createReminderService({
  persistence: {
    get: (id) => bookmarkRepository.get(id),

    setReminder: (id, remindAt) =>
      useBookmarks.getState().setReminder(id, remindAt),
  },
});
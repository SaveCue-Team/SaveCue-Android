import type { BookmarkRepository } from './BookmarkRepository';
import type {
  Bookmark, NewBookmarkInput, Status, UpdateBookmarkInput,
} from '../domain/types';

const now = Date.now();

export const SAMPLE_BOOKMARKS: Bookmark[] = [
  {
    id: 'sample-1', url: 'https://www.youtube.com/watch?v=abc',
    title: 'Nấu ăn cuối tuần', alias: 'Món ngon', thumbnailUrl: null,
    source: 'youtube', status: 'UNREAD', metadataStatus: 'DONE',
    remindAt: null, tags: ['nau an'], createdAt: now, updatedAt: now,
  },
  // TODO: add tiktok / facebook / web / FAILED / IN_PROGRESS / DONE samples
];

/** In-memory implementation so B can build screens before SQLite is ready. */
export class FakeBookmarkRepository implements BookmarkRepository {
  private items: Bookmark[] = [...SAMPLE_BOOKMARKS];

  async list(query?: string, status?: Status) { return this.items; /* TODO filter */ }
  async get(id: string) { return this.items.find((b) => b.id === id) ?? null; }
  async allTags() { return []; /* TODO */ }
  async add(input: NewBookmarkInput): Promise<Bookmark> { throw new Error('not implemented'); }
  async update(id: string, input: UpdateBookmarkInput) { /* TODO */ }
  async updateStatus(id: string, status: Status) { /* TODO */ }
  async setReminder(id: string, remindAt: number | null) { /* TODO */ }
  async remove(id: string) { /* TODO */ }
  async refreshPendingMetadata() { /* no-op */ }
}

import type { BookmarkRepository } from './BookmarkRepository';
import { SqliteBookmarkRepository } from './sqliteBookmarkRepository';
import { FakeBookmarkRepository } from './fakeBookmarkRepository';

// Flip while SQLite is not ready, or via env flag.
const USE_FAKE = false;

export const bookmarkRepository: BookmarkRepository = USE_FAKE
  ? new FakeBookmarkRepository()
  : new SqliteBookmarkRepository();

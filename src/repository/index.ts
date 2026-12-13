import { randomUUID } from 'expo-crypto';
import { getDatabase } from '../db/database';
import type { BookmarkRepository } from './BookmarkRepository';
import { FakeBookmarkRepository } from './fakeBookmarkRepository';
import { SqliteBookmarkRepository } from './sqliteBookmarkRepository';

// Flip while SQLite is not ready, or via env flag.
const USE_FAKE = false;

export const bookmarkRepository: BookmarkRepository = USE_FAKE
  ? new FakeBookmarkRepository()
  : new SqliteBookmarkRepository({
      db: getDatabase, // lazy: initDatabase() must resolve before the first call
      newId: randomUUID,
      // TODO: pass fetchMetadata from '../api/metadataApi' once it is implemented.
      // null keeps new rows PENDING (T-09) instead of marking them all FAILED.
      fetchMetadata: null,
    });

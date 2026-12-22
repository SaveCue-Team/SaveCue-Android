import { randomUUID } from 'expo-crypto';
import { fetchMetadata } from '../api/metadataApi';
import { getDatabase } from '../db/database';
import { expoFileStore } from '../files/expoFileStore';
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
      files: expoFileStore,
      fetchMetadata, // mock until EXPO_PUBLIC_METADATA_URL is set
    });

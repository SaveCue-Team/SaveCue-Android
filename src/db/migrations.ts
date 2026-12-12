import type { SQLiteDatabase } from 'expo-sqlite';
import { CREATE_BOOKMARK_TABLE, CREATE_TAG_TABLE } from './schema';

type Migration = (db: SQLiteDatabase) => Promise<void>;

/** Index i = migration to version i + 1. Append only, never edit old ones. */
export const MIGRATIONS: Migration[] = [
  async (db) => {
    await db.execAsync(CREATE_BOOKMARK_TABLE);
    await db.execAsync(CREATE_TAG_TABLE);
  },
];

/** Read PRAGMA user_version, run pending migrations, update version. */
export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  // TODO
  throw new Error('not implemented');
}

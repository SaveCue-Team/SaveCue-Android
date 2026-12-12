import type { SQLiteDatabase } from 'expo-sqlite';

export const DB_NAME = 'savecue.db';

/** Open DB once (singleton), PRAGMA foreign_keys = ON, run migrations. Call from app/_layout.tsx. */
export async function initDatabase(): Promise<SQLiteDatabase> {
  // TODO
  throw new Error('not implemented');
}

export function getDatabase(): SQLiteDatabase {
  // TODO: throw if initDatabase() not called yet
  throw new Error('not implemented');
}

import * as SQLite from 'expo-sqlite';
import { runMigrations } from './migrations';
import type { Db, SqlParam } from './types';

export const DB_NAME = 'savecue.db';

let instance: Db | null = null;
let opening: Promise<Db> | null = null;

/** Wrap expo-sqlite in the minimal `Db` interface the repository uses. */
export function adaptExpoDb(sqlite: SQLite.SQLiteDatabase, insideTransaction = false): Db {
  return {
    execAsync: (sql) => sqlite.execAsync(sql),

    async runAsync(sql, params: SqlParam[] = []) {
      const r = await sqlite.runAsync(sql, params);
      return { changes: r.changes, lastInsertRowId: r.lastInsertRowId };
    },

    getAllAsync<T>(sql: string, params: SqlParam[] = []) {
      return sqlite.getAllAsync<T>(sql, params);
    },

    getFirstAsync<T>(sql: string, params: SqlParam[] = []) {
      return sqlite.getFirstAsync<T>(sql, params);
    },

    withTransactionAsync(task) {
      if (insideTransaction) {
        return Promise.reject(new Error('Nested transactions are not supported'));
      }
      // Exclusive transaction = its own connection, so unrelated queries (e.g. background
      // metadata updates) cannot leak into it. NOTE: that connection does NOT inherit
      // `PRAGMA foreign_keys = ON`, so repository code deletes child rows explicitly.
      return sqlite.withExclusiveTransactionAsync((txn) => task(adaptExpoDb(txn, true)));
    },
  };
}

/** Open the DB once, enable pragmas, run migrations. Await this in app/_layout.tsx before rendering. */
export function initDatabase(): Promise<Db> {
  if (instance) return Promise.resolve(instance);

  opening ??= (async () => {
    const sqlite = await SQLite.openDatabaseAsync(DB_NAME);
    await sqlite.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    const db = adaptExpoDb(sqlite);
    await runMigrations(db);
    instance = db;
    return db;
  })().catch((err) => {
    opening = null; // allow retry
    throw err;
  });

  return opening;
}

/** Sync accessor for the repository. Throws if initDatabase() has not resolved yet. */
export function getDatabase(): Db {
  if (!instance) throw new Error('Database not initialised: await initDatabase() first');
  return instance;
}
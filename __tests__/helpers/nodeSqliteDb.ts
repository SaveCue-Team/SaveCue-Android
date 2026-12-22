/// <reference types="node" />
/**
 * Test-only `Db` backed by Node's built-in SQLite (no native module needed).
 * If Jest cannot resolve `node:sqlite`, swap in better-sqlite3 here; only this file changes.
 *
 * Foreign keys are deliberately OFF to mimic expo's exclusive-transaction connection,
 * so tests prove the repository does not rely on ON DELETE CASCADE.
 */
import { DatabaseSync } from 'node:sqlite';
import type { Db, SqlParam } from '../../src/db/types';

export function createTestDb(foreignKeys = false): Db {
  const sqlite = new DatabaseSync(':memory:', { enableForeignKeyConstraints: foreignKeys });
  let queue: Promise<unknown> = Promise.resolve(); // one transaction at a time, like a real connection

  const db: Db = {
    async execAsync(sql) {
      sqlite.exec(sql);
    },
    async runAsync(sql, params: SqlParam[] = []) {
      const r = sqlite.prepare(sql).run(...params);
      return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) };
    },
    async getAllAsync<T>(sql: string, params: SqlParam[] = []) {
      return sqlite.prepare(sql).all(...params) as unknown as T[];
    },
    async getFirstAsync<T>(sql: string, params: SqlParam[] = []) {
      return ((sqlite.prepare(sql).get(...params) as unknown as T | undefined) ?? null);
    },
    withTransactionAsync(task) {
      const run = queue.then(async () => {
        sqlite.exec('BEGIN');
        try {
          await task(db);
          sqlite.exec('COMMIT');
        } catch (e) {
          sqlite.exec('ROLLBACK');
          throw e;
        }
      });
      queue = run.catch(() => undefined);
      return run;
    },
  };
  return db;
}
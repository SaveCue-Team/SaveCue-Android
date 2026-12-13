/**
 * Minimal DB surface the repository depends on.
 * expo-sqlite is wrapped to this shape in database.ts; tests use a node:sqlite adapter.
 */
export type SqlParam = string | number | null;

export interface RunResult {
  changes: number;
  lastInsertRowId: number;
}

export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: SqlParam[]): Promise<RunResult>;
  getAllAsync<T>(sql: string, params?: SqlParam[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: SqlParam[]): Promise<T | null>;
  /**
   * Run `task` in one transaction (commit on resolve, rollback on throw).
   * Use the `tx` handed to the task for every statement inside it. No nesting.
   */
  withTransactionAsync(task: (tx: Db) => Promise<void>): Promise<void>;
}
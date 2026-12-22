import { CREATE_BOOKMARK_TABLE, CREATE_INDEXES, CREATE_TAG_TABLE, REBUILD_FOR_FILES_AND_TAGS } from './schema';
import type { Db } from './types';

export type Migration = (tx: Db) => Promise<void>;

/**
 * Index i = migration that upgrades the DB to version i + 1.
 * Append only. Never edit a migration once it has shipped.
 */
export const MIGRATIONS: Migration[] = [
  async (tx) => {
    await tx.execAsync(CREATE_BOOKMARK_TABLE);
    await tx.execAsync(CREATE_TAG_TABLE);
    await tx.execAsync(CREATE_INDEXES);
  },
  (tx) => tx.execAsync(REBUILD_FOR_FILES_AND_TAGS),
];

export const LATEST_VERSION = MIGRATIONS.length;

/** Read PRAGMA user_version and run every pending migration, each in its own transaction. */
export async function runMigrations(db: Db): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  if (current > LATEST_VERSION) {
    throw new Error(
      `Database schema v${current} is newer than this app supports (v${LATEST_VERSION})`,
    );
  }

  for (let v = current; v < LATEST_VERSION; v++) {
    await db.withTransactionAsync(async (tx) => {
      await MIGRATIONS[v](tx);
      await tx.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
}
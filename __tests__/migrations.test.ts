import { LATEST_VERSION, runMigrations } from '../src/db/migrations';
import { createTestDb } from './helpers/nodeSqliteDb';

const version = async (db: ReturnType<typeof createTestDb>) =>
  (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version;

describe('runMigrations', () => {
  it('creates the schema and sets user_version', async () => {
    const db = createTestDb();
    await runMigrations(db);
    expect(await version(db)).toBe(LATEST_VERSION);
    const tables = await db.getAllAsync<{ name: string }>(
      `SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name`,
    );
    expect(tables.map((t) => t.name)).toEqual(['bookmark', 'bookmark_tag']);
  });

  it('is idempotent', async () => {
    const db = createTestDb();
    await runMigrations(db);
    await runMigrations(db);
    expect(await version(db)).toBe(LATEST_VERSION);
  });

  it('refuses a database newer than the app', async () => {
    const db = createTestDb();
    await db.execAsync('PRAGMA user_version = 99');
    await expect(runMigrations(db)).rejects.toThrow('newer');
  });
});
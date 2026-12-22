import { LATEST_VERSION, MIGRATIONS, runMigrations } from '../src/db/migrations';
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
    expect(tables.map((t) => t.name)).toEqual(['bookmark', 'bookmark_tag', 'tag']);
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

it.each([false, true])('v1 -> v2 keeps bookmarks and tag links (foreign keys on: %s)', async (foreignKeys) => {
  const db = createTestDb(foreignKeys);
  await MIGRATIONS[0](db);
  await db.execAsync(`PRAGMA user_version = 1;
    INSERT INTO bookmark VALUES ('a','https://a.com','T','Al',NULL,'web','DONE','FAILED',5,'t al x y',1,2);
    INSERT INTO bookmark VALUES ('b','https://b.com',NULL,NULL,NULL,'web','UNREAD','PENDING',NULL,'x',3,4);
    INSERT INTO bookmark_tag VALUES ('a','x'),('a','y'),('b','x');`);
  await runMigrations(db);
  expect(await db.getAllAsync('SELECT bookmarkId, tag FROM bookmark_tag ORDER BY 1, 2')).toEqual([
    { bookmarkId: 'a', tag: 'x' }, { bookmarkId: 'a', tag: 'y' }, { bookmarkId: 'b', tag: 'x' },
  ]);
  expect(await db.getAllAsync('SELECT name FROM tag ORDER BY 1')).toEqual([{ name: 'x' }, { name: 'y' }]);
  expect(await db.getFirstAsync(`SELECT * FROM bookmark WHERE id = 'a'`)).toMatchObject({
    url: 'https://a.com', title: 'T', alias: 'Al', status: 'DONE', metadataStatus: 'FAILED',
    remindAt: 5, searchText: 't al x y', createdAt: 1, updatedAt: 2, fileUri: null,
  });
  const indexes = await db.getAllAsync(`SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%'`);
  expect(indexes).toHaveLength(4);
});

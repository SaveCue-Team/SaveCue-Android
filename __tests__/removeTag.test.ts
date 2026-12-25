import { LibraryStore } from '../src/data/libraryStore';
import { runMigrations } from '../src/db/migrations';
import type { BookmarkRepository } from '../src/repository/BookmarkRepository';
import { FakeBookmarkRepository } from '../src/repository/fakeBookmarkRepository';
import { SqliteBookmarkRepository } from '../src/repository/sqliteBookmarkRepository';
import { createTestDb } from './helpers/nodeSqliteDb';

// The real bindings open expo-sqlite, which does not exist in Node.
jest.mock('../src/data/apiBindings', () => ({ apiBindings: {} }));

async function sqlite() {
  const db = createTestDb();
  await runMigrations(db);
  let n = 0;
  return { db, repo: new SqliteBookmarkRepository({ db: () => db, newId: () => `id-${++n}` }) };
}

describe.each<[string, () => Promise<BookmarkRepository>]>([
  ['sqlite', async () => (await sqlite()).repo],
  ['fake', async () => new FakeBookmarkRepository()],
])('removeTag (%s)', (_name, open) => {
  it('gives "unknown" only to bookmarks left without a tag, and deletes none', async () => {
    const repo = await open();
    const before = (await repo.list()).length;
    const a = await repo.add({ url: 'https://a.com/1', tags: ['gone', 'keep'] });
    const b = await repo.add({ url: 'https://a.com/2', tags: ['gone'] });
    const c = await repo.add({ url: 'https://a.com/3', tags: ['keep'] });
    await repo.removeTag(' GONE ');
    expect((await repo.get(a.id))?.tags).toEqual(['keep']);
    expect((await repo.get(b.id))?.tags).toEqual(['unknown']);
    expect((await repo.get(c.id))?.tags).toEqual(['keep']);
    expect(await repo.list()).toHaveLength(before + 3);
    expect(await repo.allTags()).toEqual(expect.arrayContaining(['keep', 'unknown']));
    expect(await repo.allTags()).not.toContain('gone');
    expect(await repo.list('gone')).toEqual([]);
    expect(await repo.list('unknown')).toHaveLength(1);
  });

  it('does not create "unknown" for an unused or missing tag', async () => {
    const repo = await open();
    await repo.createTag('unused');
    await repo.removeTag('unused');
    await repo.removeTag('missing');
    expect(await repo.allTags()).not.toContain('unused');
    expect(await repo.allTags()).not.toContain('unknown');
  });

  it('does not create "unknown" when every bookmark keeps another tag', async () => {
    const repo = await open();
    await repo.add({ url: 'https://a.com/1', tags: ['gone', 'keep'] });
    await repo.removeTag('gone');
    expect(await repo.allTags()).not.toContain('unknown');
  });

  it('can delete "unknown" itself, and does not duplicate it', async () => {
    const repo = await open();
    const b = await repo.add({ url: 'https://a.com/1', tags: ['x', 'unknown'] });
    await repo.removeTag('x');
    expect((await repo.get(b.id))?.tags).toEqual(['unknown']);
    await repo.removeTag('unknown');
    expect((await repo.get(b.id))?.tags).toEqual([]);
    expect(await repo.allTags()).not.toContain('unknown');
  });
});

test('a failure part-way rolls everything back', async () => {
  const { db, repo } = await sqlite();
  const b = await repo.add({ url: 'https://a.com/1', tags: ['x'] });
  await db.execAsync(`CREATE TRIGGER boom BEFORE UPDATE ON bookmark BEGIN SELECT RAISE(ABORT, 'boom'); END`);
  await expect(repo.removeTag('x')).rejects.toThrow('boom');
  expect((await repo.get(b.id))?.tags).toEqual(['x']);
  expect(await repo.allTags()).toEqual(['x']);
});

test('demo data source: published state matches what a reload returns', async () => {
  const library = new LibraryStore({}, 'mock-only');
  await library.load();
  // A tag that is some bookmark's only one; make sure the demo data has it.
  const { id, tags: [tag] } = library.getSnapshot().bookmarks.data.find((b) => b.tags.length > 0)!;
  await library.update(id, { tags: [tag] });
  const count = library.getSnapshot().bookmarks.data.length;
  await library.removeTag(tag);
  const { bookmarks, tags } = library.getSnapshot();
  expect(bookmarks.data).toHaveLength(count);
  expect(tags.data).toContain('unknown');
  await library.load();
  expect(library.getSnapshot().bookmarks.data).toEqual(bookmarks.data);
  expect(library.getSnapshot().tags.data).toEqual(tags.data);
});

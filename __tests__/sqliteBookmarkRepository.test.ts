import { runMigrations } from '../src/db/migrations';
import type { Db } from '../src/db/types';
import { BookmarkNotFoundError, InvalidUrlError } from '../src/domain/errors';
import type { MetadataResult } from '../src/domain/types';
import { SqliteBookmarkRepository } from '../src/repository/sqliteBookmarkRepository';
import { createTestDb } from './helpers/nodeSqliteDb';

type Fetcher = (url: string) => Promise<MetadataResult>;

const META: MetadataResult = {
  url: 'https://www.youtube.com/watch?v=abc',
  title: 'Video title',
  thumbnailUrl: 'https://img.example/x.jpg',
  source: 'youtube',
};

async function setup(opts: { db?: Db; fetchMetadata?: Fetcher | null; concurrency?: number } = {}) {
  const db = opts.db ?? createTestDb();
  await runMigrations(db);
  let t = 1000;
  let n = 0;
  const repo = new SqliteBookmarkRepository({
    db: () => db,
    newId: () => `id-${++n}`,
    now: () => ++t,
    fetchMetadata: opts.fetchMetadata ?? null,
    concurrency: opts.concurrency,
  });
  return { db, repo };
}

describe('add', () => {
  it('inserts UNREAD + PENDING with normalized url, source and tags', async () => {
    const { repo } = await setup();
    const b = await repo.add({
      url: ' https://www.youtube.com/watch?v=abc&si=zzz#t ',
      alias: ' Món ngon ',
      tags: ['Nấu Ăn', 'nấu ăn', ''],
    });
    expect(b).toEqual({
      id: 'id-1', url: 'https://www.youtube.com/watch?v=abc', title: null, alias: 'Món ngon',
      thumbnailUrl: null, source: 'youtube', status: 'UNREAD', metadataStatus: 'PENDING',
      remindAt: null, tags: ['nấu ăn'], createdAt: 1001, updatedAt: 1001,
    });
    expect(await repo.get('id-1')).toEqual(b);
  });

  it('throws InvalidUrlError and stores nothing', async () => {
    const { repo } = await setup();
    await expect(repo.add({ url: 'not a url' })).rejects.toThrow(InvalidUrlError);
    expect(await repo.list()).toHaveLength(0);
  });

  it('keeps an EXTRA_SUBJECT title and allows duplicate URLs (MVP)', async () => {
    const { repo } = await setup();
    await repo.add({ url: 'https://a.com/x', title: ' Shared title ' });
    await repo.add({ url: 'https://a.com/x' });
    const all = await repo.list();
    expect(all).toHaveLength(2);
    expect(all.filter((b) => b.title === 'Shared title')).toHaveLength(1);
    expect(all.filter((b) => b.title === null)).toHaveLength(1);
  });

  it('does not wait for the network', async () => {
    const { repo } = await setup({ fetchMetadata: () => new Promise(() => {}) });
    const b = await repo.add({ url: 'https://a.com/x' });
    expect(b.metadataStatus).toBe('PENDING');
  });
});

describe('list / search', () => {
  it('returns newest first and filters by status', async () => {
    const { repo } = await setup();
    await repo.add({ url: 'https://a.com/1' });
    await repo.add({ url: 'https://a.com/2' });
    await repo.add({ url: 'https://a.com/3' });
    await repo.updateStatus('id-2', 'DONE');
    expect((await repo.list()).map((b) => b.id)).toEqual(['id-3', 'id-2', 'id-1']);
    expect((await repo.list(undefined, 'DONE')).map((b) => b.id)).toEqual(['id-2']);
  });

  it('finds "Nấu ăn" with "nau an" (alias, title and tags)', async () => {
    const { repo } = await setup();
    await repo.add({ url: 'https://a.com/1', alias: 'Nấu ăn' });
    await repo.add({ url: 'https://a.com/2', title: 'Đường đi Đà Lạt' });
    await repo.add({ url: 'https://a.com/3', tags: ['Cuối tuần'] });
    expect((await repo.list('nau an')).map((b) => b.id)).toEqual(['id-1']);
    expect((await repo.list('duong da lat')).map((b) => b.id)).toEqual(['id-2']);
    expect((await repo.list('CUOI')).map((b) => b.id)).toEqual(['id-3']);
  });

  it('requires every word to match', async () => {
    const { repo } = await setup();
    await repo.add({ url: 'https://a.com/1', alias: 'nấu ăn cuối tuần' });
    expect(await repo.list('nau tuan')).toHaveLength(1);
    expect(await repo.list('nau xyz')).toHaveLength(0);
  });

  it('treats % and _ literally', async () => {
    const { repo } = await setup();
    await repo.add({ url: 'https://a.com/1', alias: '100% sure' });
    await repo.add({ url: 'https://a.com/2', alias: 'a_b' });
    await repo.add({ url: 'https://a.com/3', alias: 'axb' });
    expect((await repo.list('%')).map((b) => b.id)).toEqual(['id-1']);
    expect((await repo.list('a_b')).map((b) => b.id)).toEqual(['id-2']);
  });

  it('combines query and status', async () => {
    const { repo } = await setup();
    await repo.add({ url: 'https://a.com/1', alias: 'x' });
    await repo.add({ url: 'https://a.com/2', alias: 'x' });
    await repo.updateStatus('id-1', 'IN_PROGRESS');
    expect((await repo.list('x', 'IN_PROGRESS')).map((b) => b.id)).toEqual(['id-1']);
  });
});

describe('update', () => {
  it('changes alias and tags and keeps search in sync', async () => {
    const { repo } = await setup();
    await repo.add({ url: 'https://a.com/1', alias: 'Cũ', tags: ['a'] });
    await repo.update('id-1', { alias: 'Mới', tags: ['C', 'b'] });
    const b = await repo.get('id-1');
    expect(b?.alias).toBe('Mới');
    expect(b?.tags).toEqual(['b', 'c']);
    expect(await repo.list('moi')).toHaveLength(1);
    expect(await repo.list('cu')).toHaveLength(0);
    expect(await repo.list('a')).toHaveLength(0);
  });

  it('undefined leaves fields alone; null or blank clears the alias', async () => {
    const { repo } = await setup();
    await repo.add({ url: 'https://a.com/1', alias: 'Giữ', tags: ['t'] });
    await repo.update('id-1', {});
    expect((await repo.get('id-1'))?.alias).toBe('Giữ');
    expect((await repo.get('id-1'))?.tags).toEqual(['t']);
    await repo.update('id-1', { alias: '  ' });
    expect((await repo.get('id-1'))?.alias).toBeNull();
    await repo.update('id-1', { tags: [] });
    expect((await repo.get('id-1'))?.tags).toEqual([]);
  });

  it('throws BookmarkNotFoundError for a missing id', async () => {
    const { repo } = await setup();
    await expect(repo.update('nope', { alias: 'x' })).rejects.toThrow(BookmarkNotFoundError);
    await expect(repo.updateStatus('nope', 'DONE')).rejects.toThrow(BookmarkNotFoundError);
    await expect(repo.setReminder('nope', 1)).rejects.toThrow(BookmarkNotFoundError);
  });
});

describe('status, reminder, remove, tags', () => {
  it('updates status and reminder', async () => {
    const { repo } = await setup();
    await repo.add({ url: 'https://a.com/1' });
    await repo.updateStatus('id-1', 'DONE');
    await repo.setReminder('id-1', 5000);
    const b = await repo.get('id-1');
    expect(b?.status).toBe('DONE');
    expect(b?.remindAt).toBe(5000);
    await repo.setReminder('id-1', null);
    expect((await repo.get('id-1'))?.remindAt).toBeNull();
    await expect(repo.setReminder('id-1', NaN)).rejects.toThrow(RangeError);
  });

  it('remove deletes the bookmark and its tags, and is idempotent', async () => {
    const { repo, db } = await setup();
    await repo.add({ url: 'https://a.com/1', tags: ['a', 'b'] });
    await repo.remove('id-1');
    await repo.remove('id-1');
    expect(await repo.get('id-1')).toBeNull();
    const left = await db.getAllAsync('SELECT * FROM bookmark_tag');
    expect(left).toHaveLength(0);
  });

  it('allTags is distinct and sorted', async () => {
    const { repo } = await setup();
    await repo.add({ url: 'https://a.com/1', tags: ['b', 'a'] });
    await repo.add({ url: 'https://a.com/2', tags: ['a', 'c'] });
    expect(await repo.allTags()).toEqual(['a', 'b', 'c']);
  });
});

describe('metadata', () => {
  it('fills in metadata in the background and notifies subscribers', async () => {
    const { repo } = await setup({ fetchMetadata: async () => META });
    let notified = 0;
    repo.subscribe(() => { notified++; });

    await repo.add({ url: 'https://www.youtube.com/watch?v=abc' });
    await repo.whenIdle();

    const b = await repo.get('id-1');
    expect(b?.metadataStatus).toBe('DONE');
    expect(b?.title).toBe('Video title');
    expect(b?.thumbnailUrl).toBe('https://img.example/x.jpg');
    expect(notified).toBe(1);
    expect(await repo.list('video title')).toHaveLength(1); // searchText recomputed
  });

  it('keeps an existing title', async () => {
    const { repo } = await setup({ fetchMetadata: async () => META });
    await repo.add({ url: 'https://a.com/1', title: 'From share' });
    await repo.whenIdle();
    expect((await repo.get('id-1'))?.title).toBe('From share');
  });

  it('marks FAILED but keeps the bookmark when the fetch fails', async () => {
    const { repo } = await setup({ fetchMetadata: async () => { throw new Error('504'); } });
    await repo.add({ url: 'https://a.com/1' });
    await repo.whenIdle();
    const b = await repo.get('id-1');
    expect(b?.metadataStatus).toBe('FAILED');
    expect(b?.url).toBe('https://a.com/1');
  });

  it('refreshPendingMetadata retries FAILED and PENDING', async () => {
    const { db, repo: offline } = await setup(); // no fetcher: stays PENDING
    await offline.add({ url: 'https://a.com/1' });
    await offline.add({ url: 'https://a.com/2' });
    await db.runAsync(`UPDATE bookmark SET metadataStatus = 'FAILED' WHERE id = 'id-2'`);

    const online = new SqliteBookmarkRepository({
      db: () => db, newId: () => 'unused', fetchMetadata: async () => META,
    });
    await online.refreshPendingMetadata();
    expect((await online.list()).map((b) => b.metadataStatus)).toEqual(['DONE', 'DONE']);
  });

  it('does not resurrect a bookmark deleted while its request was in flight', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    const { repo } = await setup({ fetchMetadata: async () => { await gate; return META; } });

    await repo.add({ url: 'https://a.com/1' });
    await repo.remove('id-1');
    release();
    await repo.whenIdle();
    expect(await repo.get('id-1')).toBeNull();
    expect(await repo.list()).toHaveLength(0);
  });

  it('limits parallel requests in refreshPendingMetadata', async () => {
    const db = createTestDb();
    const { repo: offline } = await setup({ db });
    for (let i = 1; i <= 7; i++) await offline.add({ url: `https://a.com/${i}` });

    let active = 0;
    let peak = 0;
    const fetchMetadata: Fetcher = async () => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 5));
      active--;
      return META;
    };
    const online = new SqliteBookmarkRepository({
      db: () => db, newId: () => 'unused', fetchMetadata, concurrency: 3,
    });
    await online.refreshPendingMetadata();
    expect(peak).toBeLessThanOrEqual(3);
    expect(peak).toBeGreaterThan(1);
    expect((await online.list()).every((b) => b.metadataStatus === 'DONE')).toBe(true);
  });

  it('never fetches the same bookmark twice at once', async () => {
    let calls = 0;
    const { repo } = await setup({
      fetchMetadata: async () => { calls++; await new Promise((r) => setTimeout(r, 5)); return META; },
    });
    await repo.add({ url: 'https://a.com/1' });
    await repo.refreshPendingMetadata(); // add() already started a sync for id-1
    await repo.whenIdle();
    expect(calls).toBe(1);
  });
});
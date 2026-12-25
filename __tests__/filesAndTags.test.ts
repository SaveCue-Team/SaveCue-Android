import { runMigrations } from '../src/db/migrations';
import { InvalidTagError, InvalidUrlError } from '../src/domain/errors';
import type { BookmarkFile } from '../src/domain/types';
import { SqliteBookmarkRepository } from '../src/repository/sqliteBookmarkRepository';
import { createTestDb } from './helpers/nodeSqliteDb';

const PDF: BookmarkFile = { uri: 'content://p/1', name: 'Bài.pdf', mimeType: 'application/pdf', kind: 'DOCUMENT', size: 9 };
const IMG: BookmarkFile = { uri: 'content://p/2', name: 'a.png', mimeType: 'image/png', kind: 'IMAGE' };

async function setup() {
  const db = createTestDb();
  await runMigrations(db);
  const stored = new Set<string>();
  let n = 0;
  const fetchMetadata = jest.fn(async (url: string) => ({
    url, title: 'Server', thumbnailUrl: 'https://s.com/auto.jpg', source: 'web' as const,
  }));
  const repo = new SqliteBookmarkRepository({
    db: () => db,
    newId: () => `id-${++n}`,
    fetchMetadata,
    files: {
      save: async () => { const uri = `file:///app/${stored.size + 1}`; stored.add(uri); return uri; },
      remove: async (uri) => { stored.delete(uri); },
    },
  });
  return { db, repo, stored, fetchMetadata };
}

describe('device files', () => {
  it('stores the copy, not the picker URI, and never asks for metadata', async () => {
    const { repo, fetchMetadata } = await setup();
    const b = await repo.add({ url: '', file: PDF });
    await repo.refreshPendingMetadata();
    expect(b).toMatchObject({
      url: '', title: 'Bài.pdf', source: 'device', metadataStatus: 'DONE', file: { ...PDF, uri: 'file:///app/1' },
    });
    expect(await repo.get(b.id)).toEqual(b);
    expect(await repo.list('bai')).toHaveLength(1);
    expect(fetchMetadata).not.toHaveBeenCalled();
  });

  it('an image that is its own thumbnail is copied once and deleted with the bookmark', async () => {
    const { repo, stored } = await setup();
    const b = await repo.add({ url: '', file: IMG, thumbnailUrl: IMG.uri });
    expect(b.thumbnailUrl).toBe(b.file?.uri);
    expect(stored.size).toBe(1);
    await repo.remove(b.id);
    expect(stored.size).toBe(0);
  });

  it('a failed insert leaves no copy behind', async () => {
    const { db, repo, stored } = await setup();
    await db.execAsync('DROP TABLE bookmark_tag');
    await expect(repo.add({ url: '', file: PDF, tags: ['x'] })).rejects.toThrow();
    expect(stored.size).toBe(0);
  });
});

describe('custom thumbnail', () => {
  it('is kept when metadata arrives; without one the server thumbnail is used', async () => {
    const { repo } = await setup();
    const custom = await repo.add({ url: 'https://a.com/1', thumbnailUrl: 'https://me.com/x.png' });
    const auto = await repo.add({ url: 'https://a.com/2' });
    await repo.whenIdle();
    expect(await repo.get(custom.id)).toMatchObject({ thumbnailUrl: 'https://me.com/x.png', title: 'Server' });
    expect(await repo.get(auto.id)).toMatchObject({ thumbnailUrl: 'https://s.com/auto.jpg' });
  });

  it('update replaces it and cleans up the old local copy', async () => {
    const { repo, stored } = await setup();
    const b = await repo.add({ url: 'https://a.com/1', thumbnailUrl: 'content://img' });
    expect(stored.size).toBe(1);
    await repo.update(b.id, { alias: 'x' });
    expect(stored.size).toBe(1);
    await repo.update(b.id, { thumbnailUrl: 'https://me.com/y.png' });
    expect((await repo.get(b.id))?.thumbnailUrl).toBe('https://me.com/y.png');
    expect(stored.size).toBe(0);
  });

  it('clearing an image bookmark thumbnail keeps the image itself', async () => {
    const { repo, stored } = await setup();
    const b = await repo.add({ url: '', file: IMG, thumbnailUrl: IMG.uri });
    await repo.update(b.id, { thumbnailUrl: null });
    expect(stored.size).toBe(1);
  });

  it('rejects other schemes', async () => {
    const { repo } = await setup();
    await expect(repo.add({ url: 'https://a.com', thumbnailUrl: 'javascript:1' })).rejects.toThrow(InvalidUrlError);
    expect(await repo.list()).toEqual([]);
  });
});

describe('tag table', () => {
  it('keeps unused tags, also after the last bookmark using them is gone', async () => {
    const { repo } = await setup();
    expect(await repo.createTag('  Nấu  Ăn ')).toBe('nấu ăn');
    const b = await repo.add({ url: 'https://a.com', tags: ['web'] });
    await repo.remove(b.id);
    expect(await repo.allTags()).toEqual(['nấu ăn', 'web']);
    await expect(repo.createTag('  ')).rejects.toThrow(InvalidTagError);
  });

  it('rename and remove update bookmarks and search', async () => {
    const { repo } = await setup();
    const b = await repo.add({ url: 'https://a.com', title: 'T', tags: ['old', 'keep'] });
    await repo.renameTag('old', 'New');
    expect((await repo.get(b.id))?.tags).toEqual(['keep', 'new']);
    expect(await repo.list('new')).toHaveLength(1);
    expect(await repo.list('old')).toHaveLength(0);
    await repo.renameTag('new', 'keep'); // merge
    expect((await repo.get(b.id))?.tags).toEqual(['keep']);
    await repo.removeTag('keep');
    expect((await repo.get(b.id))?.tags).toEqual(['unknown']);
    expect(await repo.allTags()).toEqual(['unknown']);
  });
});

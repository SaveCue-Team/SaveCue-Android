import type { Bookmark as UiBookmark } from '../src/data/contracts';
import { createCoreBindings } from '../src/data/coreBindings';
import { LibraryStore } from '../src/data/libraryStore';
import { runMigrations } from '../src/db/migrations';
import { SqliteBookmarkRepository } from '../src/repository/sqliteBookmarkRepository';
import { createBookmarksStore } from '../src/store/bookmarksStore';
import { createTestDb } from './helpers/nodeSqliteDb';

// The real bindings open expo-sqlite, which does not exist in Node.
jest.mock('../src/data/apiBindings', () => ({ apiBindings: {} }));

async function setup() {
  const db = createTestDb();
  await runMigrations(db);
  let seq = 0;
  const repo = new SqliteBookmarkRepository({
    db: () => db,
    newId: () => `id-${++seq}`,
    files: { save: async () => 'file:///app/copy', remove: async () => undefined },
    fetchMetadata: async (url) => ({ url, title: 'From server', thumbnailUrl: 'https://e.com/t.png', source: 'web' }),
  });
  const open = async () => {
    const library = new LibraryStore(createCoreBindings(createBookmarksStore({ repo })), 'api-first');
    await library.load();
    return library;
  };
  return { repo, open, library: await open() };
}

const draft = (over: Partial<UiBookmark> = {}): UiBookmark => ({
  id: 'local-1', url: 'https://example.com/a', title: 'A', alias: null, thumbnailUrl: null, source: 'web',
  status: 'UNREAD', remindAt: null, tags: [], createdAt: 1, contentType: 'ARTICLE', ...over,
});

test('an empty database shows an empty library, never the demo data', async () => {
  const { library } = await setup();
  const { bookmarks, tags, notifications } = library.getSnapshot();
  for (const r of [bookmarks, tags, notifications]) {
    expect(r).toMatchObject({ status: 'success', isUsingMock: false, data: [] });
  }
});

test('created bookmark keeps every field and survives a restart', async () => {
  const { repo, library, open } = await setup();
  const remindAt = Date.now() + 60_000;
  await library.createTag('Nấu Ăn');
  await library.createBookmark(draft({ alias: 'x', tags: ['nấu ăn'], status: 'DONE', remindAt }));
  await repo.whenIdle();

  const reopened = await open();
  expect(reopened.getSnapshot().bookmarks.data).toEqual([expect.objectContaining({
    id: 'id-1', title: 'A', alias: 'x', tags: ['nấu ăn'], status: 'DONE', remindAt,
    thumbnailUrl: 'https://e.com/t.png',
  })]);
  expect(reopened.getSnapshot().tags.data).toEqual(['nấu ăn']);
});

test('update, tag rename, tag removal and delete reach SQLite', async () => {
  const { repo, library } = await setup();
  await library.createTag('old');
  const { id } = await library.createBookmark(draft({ tags: ['old'] }));
  await library.update(id, { alias: 'new alias', tags: ['old'], status: 'IN_PROGRESS', remindAt: null });
  expect(await repo.get(id)).toMatchObject({ alias: 'new alias', status: 'IN_PROGRESS' });
  await library.renameTag('old', 'New');
  expect((await repo.get(id))?.tags).toEqual(['new']);
  await library.removeTag('new');
  expect((await repo.get(id))?.tags).toEqual(['unknown']);
  expect(library.getSnapshot().bookmarks.data[0].tags).toEqual(['unknown']);
  expect(library.getSnapshot().tags.data).toEqual(['unknown']);
  await library.removeBookmark(id);
  expect(await repo.list()).toEqual([]);
});

test('device files, custom thumbnails and unused tags survive a restart', async () => {
  const { repo, library, open } = await setup();
  const file = { uri: 'content://x', name: 'x.pdf', mimeType: 'application/pdf', kind: 'DOCUMENT' as const };
  await library.createTag('unused');
  await library.createBookmark(draft({ url: '', source: 'device', title: 'x.pdf', file }));
  await library.createBookmark(draft({ thumbnailUrl: 'https://me.com/t.png' }));
  await repo.whenIdle();
  const { bookmarks, tags } = (await open()).getSnapshot();
  expect(tags.data).toEqual(['unused']);
  expect(bookmarks.data).toEqual(expect.arrayContaining([
    expect.objectContaining({ source: 'device', contentType: 'DOCUMENT', file: { ...file, uri: 'file:///app/copy' } }),
    expect.objectContaining({ source: 'web', thumbnailUrl: 'https://me.com/t.png' }),
  ]));
});

test('only due reminders become notifications, and they can be marked read', async () => {
  const { repo, library } = await setup();
  const due = await repo.add({ url: 'https://example.com/due', title: 'Due' });
  const later = await repo.add({ url: 'https://example.com/later', title: 'Later' });
  await repo.setReminder(due.id, Date.now() - 1000);
  await repo.setReminder(later.id, Date.now() + 60_000);
  await repo.whenIdle();
  await library.load();
  const [notification, ...rest] = library.getSnapshot().notifications.data;
  expect(rest).toEqual([]);
  expect(notification).toMatchObject({ bookmarkId: due.id, isRead: false });
  await library.markRead(notification.id);
  await library.load();
  expect(library.getSnapshot().notifications.data[0].isRead).toBe(true);
});

test('notification read flags survive a restart when a read store is given', async () => {
  const { repo } = await setup();
  let saved: string[] = [];
  const readStore = { load: async () => saved, save: async (ids: string[]) => { saved = ids; } };
  const open = async () => {
    const library = new LibraryStore(createCoreBindings(createBookmarksStore({ repo }), undefined, readStore), 'api-first');
    await library.load();
    return library;
  };

  const library = await open();
  await library.createBookmark(draft({ remindAt: Date.now() - 60_000 }));
  await library.createBookmark(draft({ url: 'https://example.com/b', remindAt: Date.now() - 30_000 }));
  await repo.whenIdle();
  await library.load();
  const [first, second] = library.getSnapshot().notifications.data;
  expect([first.isRead, second.isRead]).toEqual([false, false]);
  await library.markRead(first.id);

  const reopened = await open();
  const after = reopened.getSnapshot().notifications.data;
  expect(after.find(item => item.id === first.id)?.isRead).toBe(true);
  expect(after.find(item => item.id === second.id)?.isRead).toBe(false);
});

test('a failing read store does not break notifications', async () => {
  const { repo } = await setup();
  const readStore = { load: async () => { throw new Error('disk'); }, save: async () => { throw new Error('disk'); } };
  const library = new LibraryStore(createCoreBindings(createBookmarksStore({ repo }), undefined, readStore), 'api-first');
  await library.load();
  await library.createBookmark(draft({ remindAt: Date.now() - 60_000 }));
  await repo.whenIdle();
  await library.load();
  const [notification] = library.getSnapshot().notifications.data;
  await expect(library.markRead(notification.id)).resolves.toMatchObject({ isRead: true });
});

test('deleting during a background reload waits for it instead of failing as busy', async () => {
  const { repo, library } = await setup();
  const { id } = await library.createBookmark(draft());
  await repo.whenIdle();
  const reload = library.load(); // e.g. metadata arrived and the list is refreshing
  await library.removeBookmark(id);
  await reload;
  expect(await repo.list()).toEqual([]);
});

test('a bookmark saved without a title shows the URL placeholder, then the fetched title', async () => {
  const { repo, library } = await setup();
  const created = await library.createBookmark(draft({ url: 'https://example.com/my-post', title: null }));
  expect(created.title).toBe('Bookmark Web 1');
  await repo.whenIdle();
  await library.load();
  expect(library.getSnapshot().bookmarks.data[0].title).toBe('From server');
});

test('changing the alias or tags reschedules a pending reminder so the notification shows them (N1)', async () => {
  const db = createTestDb();
  await runMigrations(db);
  const repo = new SqliteBookmarkRepository({
    db: () => db,
    newId: () => 'id-1',
    files: { save: async () => 'file:///app/copy', remove: async () => undefined },
    fetchMetadata: async (url) => ({ url, title: 'From server', thumbnailUrl: null, source: 'web' }),
  });
  const store = createBookmarksStore({ repo });
  const reminders = {
    setBookmarkReminder: jest.fn(async (id: string, at: number) => { await store.getState().setReminder(id, at); }),
    cancelBookmarkReminder: jest.fn(async (id: string) => { await store.getState().setReminder(id, null); }),
  };
  const library = new LibraryStore(createCoreBindings(store, reminders), 'api-first');
  await library.load();
  const at = Date.now() + 60 * 60_000;
  const { id } = await library.createBookmark(draft({ remindAt: at }));
  await repo.whenIdle();
  reminders.setBookmarkReminder.mockClear();

  await library.update(id, { alias: 'Xeelee 8' });
  expect(reminders.setBookmarkReminder).toHaveBeenCalledWith(id, at);

  reminders.setBookmarkReminder.mockClear();
  await library.update(id, { status: 'IN_PROGRESS' });
  expect(reminders.setBookmarkReminder).not.toHaveBeenCalled();

  // A failed reschedule does not fail the edit that was already saved.
  reminders.setBookmarkReminder.mockRejectedValueOnce(new Error('denied'));
  await expect(library.update(id, { tags: ['xeelee'] })).resolves.toBeDefined();
  expect((await repo.get(id))?.tags).toEqual(['xeelee']);
});

test('links without a title are numbered per source in save order (N2)', async () => {
  const db = createTestDb();
  await runMigrations(db);
  let seq = 0;
  const repo = new SqliteBookmarkRepository({
    db: () => db,
    newId: () => `id-${++seq}`,
    files: { save: async () => 'file:///app/copy', remove: async () => undefined },
    fetchMetadata: async () => { throw new Error('login wall'); },
  });
  const library = new LibraryStore(createCoreBindings(createBookmarksStore({ repo })), 'api-first');
  await library.load();
  const save = (url: string, source: UiBookmark['source'], title: string | null = null) =>
    library.createBookmark(draft({ url, source, title }));

  expect((await save('https://www.facebook.com/share/v/a', 'facebook')).title).toBe('Bookmark Facebook 1');
  await save('https://www.youtube.com/watch?v=x', 'youtube', 'A real title');
  expect((await save('https://www.facebook.com/share/v/b', 'facebook')).title).toBe('Bookmark Facebook 2');
  expect((await save('https://www.youtube.com/watch?v=y', 'youtube')).title).toBe('Bookmark YouTube 2');
  await repo.whenIdle();
  await library.load();
  const titles = library.getSnapshot().bookmarks.data.map(b => b.title);
  expect(titles).toEqual(expect.arrayContaining(['Bookmark Facebook 1', 'Bookmark Facebook 2', 'A real title', 'Bookmark YouTube 2']));
  // Nothing is stored: the title column stays empty so a later metadata fetch can fill it.
  expect((await repo.list()).filter(b => b.title === null)).toHaveLength(3);
});

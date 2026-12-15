import { InvalidUrlError } from '../src/domain/errors';
import type { Bookmark } from '../src/domain/types';
import type { BookmarkRepository } from '../src/repository/BookmarkRepository';
import { FakeBookmarkRepository } from '../src/repository/fakeBookmarkRepository';
import { createBookmarksStore } from '../src/store/bookmarksStore';

/** Fake repo that also lets a test fire the background-change listeners. */
class TestRepo extends FakeBookmarkRepository {
  changeListeners: (() => void)[] = [];
  refreshCalls = 0;
  override subscribe(l: () => void) {
    this.changeListeners.push(l);
    return () => undefined;
  }
  override async refreshPendingMetadata() {
    this.refreshCalls++;
  }
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('bookmarks store', () => {
  it('init waits for ready, loads items and tags, subscribes and starts the metadata retry', async () => {
    const repo = new TestRepo();
    const order: string[] = [];
    const store = createBookmarksStore({ repo, ready: async () => { order.push('ready'); } });

    await Promise.all([store.getState().init(), store.getState().init()]); // idempotent
    const s = store.getState();
    expect(order).toEqual(['ready']);
    expect(s.ready).toBe(true);
    expect(s.items).toHaveLength(4);
    expect(s.tags).toEqual(['du lịch', 'mẹo', 'nấu ăn']);
    expect(repo.changeListeners).toHaveLength(1);
    expect(repo.refreshCalls).toBe(1);
  });

  it('a failing init sets error instead of rejecting, and can be retried', async () => {
    let fail = true;
    const store = createBookmarksStore({
      repo: new TestRepo(),
      ready: async () => { if (fail) throw new Error('db'); },
    });
    await store.getState().init();
    expect(store.getState()).toMatchObject({ ready: false, error: new Error('db') });

    fail = false;
    await store.getState().init();
    expect(store.getState()).toMatchObject({ ready: true, error: null });
  });

  it('reloads when the repository reports a background change', async () => {
    const repo = new TestRepo();
    const store = createBookmarksStore({ repo });
    await store.getState().init();
    await repo.add({ url: 'https://a.com/new' }); // behind the store's back
    repo.changeListeners.forEach((l) => l());
    await flush();
    expect(store.getState().items).toHaveLength(5);
  });

  it('filters by query and status', async () => {
    const store = createBookmarksStore({ repo: new TestRepo() });
    await store.getState().setQuery('nau an');
    expect(store.getState().items.map((b) => b.id)).toEqual(['sample-1', 'sample-2']);
    await store.getState().setStatusFilter('IN_PROGRESS');
    expect(store.getState().items.map((b) => b.id)).toEqual(['sample-2']);
    await store.getState().setQuery('');
    await store.getState().setStatusFilter(undefined);
    expect(store.getState().items).toHaveLength(4);
  });

  it('reloads after every write', async () => {
    const store = createBookmarksStore({ repo: new TestRepo() });
    const s = () => store.getState();

    const b = await s().add({ url: 'https://a.com/x', tags: ['mới'] });
    expect(s().items[0].id).toBe(b.id);
    expect(s().tags).toContain('mới');

    await s().updateStatus(b.id, 'DONE');
    expect(s().items.find((x) => x.id === b.id)?.status).toBe('DONE');

    await s().update(b.id, { alias: 'Tên' });
    await s().setReminder(b.id, 123);
    expect(s().items.find((x) => x.id === b.id)).toMatchObject({ alias: 'Tên', remindAt: 123 });

    await s().remove(b.id);
    expect(s().items.find((x) => x.id === b.id)).toBeUndefined();
  });

  it('passes write errors to the caller', async () => {
    const store = createBookmarksStore({ repo: new TestRepo() });
    await expect(store.getState().add({ url: 'not a url' })).rejects.toThrow(InvalidUrlError);
  });

  it('keeps only the newest load result when searches overlap', async () => {
    const releases: (() => void)[] = [];
    const base = new FakeBookmarkRepository();
    const slow: BookmarkRepository = Object.assign(Object.create(base), {
      list: (q?: string) => new Promise<Bookmark[]>((resolve) => {
        releases.push(() => base.list(q).then(resolve));
      }),
    });
    const store = createBookmarksStore({ repo: slow });

    const first = store.getState().setQuery('nau');
    const second = store.getState().setQuery('da lat');
    releases[1](); // newer search answers first
    await second;
    releases[0]();
    await first;
    expect(store.getState().items.map((b) => b.id)).toEqual(['sample-3']);
    expect(store.getState().loading).toBe(false);
  });
});

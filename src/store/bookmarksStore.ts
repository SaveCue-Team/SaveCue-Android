import { create } from 'zustand';
import type { Bookmark, NewBookmarkInput, Status, UpdateBookmarkInput } from '../domain/types';
import type { BookmarkRepository } from '../repository/BookmarkRepository';

export interface BookmarksState {
  items: Bookmark[];
  /** Every tag, sorted, including unused ones; for the tag picker / filter UI. */
  tags: string[];
  loading: boolean;
  /** Last load() failure, cleared by the next successful load. Write errors are thrown to the caller instead. */
  error: Error | null;
  query: string;
  statusFilter: Status | undefined;
  /** True once init() has finished its first load. */
  ready: boolean;

  /**
   * Call once at app start (app/_layout.tsx). Idempotent. Opens the DB, loads, starts metadata retry.
   * Never rejects: on failure `error` is set and `ready` stays false; call again to retry.
   */
  init(): Promise<void>;
  load(): Promise<void>;
  setQuery(q: string): Promise<void>;
  setStatusFilter(s: Status | undefined): Promise<void>;

  /** Throws InvalidUrlError so the screen can show it. */
  add(input: NewBookmarkInput): Promise<Bookmark>;
  update(id: string, input: UpdateBookmarkInput): Promise<void>;
  updateStatus(id: string, status: Status): Promise<void>;
  setReminder(id: string, remindAt: number | null): Promise<void>;
  remove(id: string): Promise<void>;

  createTag(name: string): Promise<string>;
  renameTag(oldName: string, newName: string): Promise<string>;
  removeTag(name: string): Promise<void>;
}

export interface StoreDeps {
  repo: BookmarkRepository;
  ready?: () => Promise<unknown>;

  beforeRemove?: (id: string) => Promise<void>;
}
/**
 * Screens use the hook this returns; they never touch the repository (T-04).
 * Every write goes to the repository, then the list is reloaded from it (SQLite is the source of truth).
 */
export function createBookmarksStore({
  repo,
  ready,
  beforeRemove,
}: StoreDeps) {
  let initPromise: Promise<void> | null = null;
  let loadSeq = 0; // only the newest load() may write its result (typing fast in search)

  return create<BookmarksState>()((set, get) => {
    const writeThenReload = async <T>(write: () => Promise<T>): Promise<T> => {
      const result = await write();
      await get().load();
      return result;
    };

    return {
      items: [],
      tags: [],
      loading: false,
      error: null,
      query: '',
      statusFilter: undefined,
      ready: false,

      init() {
        initPromise ??= (async () => {
          await ready?.();
          repo.subscribe(() => { void get().load(); }); // metadata arrived / failed in the background
          await get().load();
          set({ ready: true });
          void repo.refreshPendingMetadata().catch(() => undefined); // T-09: retry on app open
        })().catch((err) => {
          initPromise = null; // calling init() again retries
          set({ error: toError(err) }); // never rejects: screens read `error` instead
        });
        return initPromise;
      },

      async load() {
        const seq = ++loadSeq;
        const { query, statusFilter } = get();
        set({ loading: true });
        try {
          const [items, tags] = await Promise.all([repo.list(query, statusFilter), repo.allTags()]);
          if (seq === loadSeq) set({ items, tags, loading: false, error: null });
        } catch (err) {
          if (seq === loadSeq) set({ loading: false, error: toError(err) });
        }
      },

      async setQuery(q) {
        set({ query: q });
        await get().load();
      },

      async setStatusFilter(s) {
        set({ statusFilter: s });
        await get().load();
      },

      add: (input) => writeThenReload(() => repo.add(input)),
      update: (id, input) => writeThenReload(() => repo.update(id, input)),
      updateStatus: (id, status) => writeThenReload(() => repo.updateStatus(id, status)),
      setReminder: (id, remindAt) => writeThenReload(() => repo.setReminder(id, remindAt)),
      remove: (id) =>
        writeThenReload(async () => {
          await beforeRemove?.(id);
          await repo.remove(id);
        }),
      createTag: (name) => writeThenReload(() => repo.createTag(name)),
      renameTag: (oldName, newName) => writeThenReload(() => repo.renameTag(oldName, newName)),
      removeTag: (name) => writeThenReload(() => repo.removeTag(name)),
    };
  });
}

function toError(err: unknown): Error {
  return err instanceof Error ? err : new Error(String(err));
}

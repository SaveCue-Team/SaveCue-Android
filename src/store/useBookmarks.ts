import { create } from 'zustand';
import type { Bookmark, NewBookmarkInput, Status, UpdateBookmarkInput } from '../domain/types';
import { bookmarkRepository as repo } from '../repository';

interface BookmarksState {
  items: Bookmark[];
  loading: boolean;
  query: string;
  statusFilter: Status | undefined;

  load(): Promise<void>;
  setQuery(q: string): Promise<void>;
  setStatusFilter(s: Status | undefined): Promise<void>;

  add(input: NewBookmarkInput): Promise<Bookmark>;
  update(id: string, input: UpdateBookmarkInput): Promise<void>;
  updateStatus(id: string, status: Status): Promise<void>;
  setReminder(id: string, remindAt: number | null): Promise<void>;
  remove(id: string): Promise<void>;
}

/** Screens use this hook only; they never touch the repository. After each write -> reload list. */
export const useBookmarks = create<BookmarksState>((set, get) => ({
  items: [],
  loading: false,
  query: '',
  statusFilter: undefined,

  async load() { /* TODO: repo.list(query, statusFilter) */ },
  async setQuery(q) { /* TODO */ },
  async setStatusFilter(s) { /* TODO */ },

  async add(input) { throw new Error('not implemented'); },
  async update(id, input) { /* TODO */ },
  async updateStatus(id, status) { /* TODO */ },
  async setReminder(id, remindAt) { /* TODO */ },
  async remove(id) { /* TODO */ },
}));

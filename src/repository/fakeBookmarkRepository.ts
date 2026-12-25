import type { BookmarkRepository } from './BookmarkRepository';
import { BookmarkNotFoundError, InvalidTagError } from '../domain/errors';
import { buildSearchText, normalizeTag, normalizeTags, removeDiacritics } from '../domain/normalize';
import { libraryTagsAfterRemoval, withoutRemovedTag } from '../domain/tags';
import { detectSource } from '../domain/sourceDetector';
import type {
  Bookmark, NewBookmarkInput, Status, UpdateBookmarkInput,
} from '../domain/types';
import { normalizeUrl } from '../domain/urlParser';

const now = Date.now();
const HOUR = 3_600_000;

export const SAMPLE_BOOKMARKS: Bookmark[] = [
  {
    id: 'sample-1', url: 'https://www.youtube.com/watch?v=abc',
    title: 'Nấu ăn cuối tuần', alias: 'Món ngon', thumbnailUrl: null,
    source: 'youtube', status: 'UNREAD', metadataStatus: 'DONE',
    remindAt: null, tags: ['nấu ăn'], createdAt: now, updatedAt: now,
  },
  {
    id: 'sample-2', url: 'https://www.tiktok.com/@chef/video/123',
    title: 'Mẹo cắt hành không cay mắt', alias: null, thumbnailUrl: null,
    source: 'tiktok', status: 'IN_PROGRESS', metadataStatus: 'DONE',
    remindAt: now + 24 * HOUR, tags: ['mẹo', 'nấu ăn'], createdAt: now - HOUR, updatedAt: now - HOUR,
  },
  {
    id: 'sample-3', url: 'https://www.facebook.com/watch?v=456',
    title: null, alias: 'Đà Lạt 3 ngày', thumbnailUrl: null,
    source: 'facebook', status: 'DONE', metadataStatus: 'FAILED',
    remindAt: null, tags: ['du lịch'], createdAt: now - 2 * HOUR, updatedAt: now - 2 * HOUR,
  },
  {
    id: 'sample-4', url: 'https://example.com/blog/react-native',
    title: null, alias: null, thumbnailUrl: null,
    source: 'web', status: 'UNREAD', metadataStatus: 'PENDING',
    remindAt: null, tags: [], createdAt: now - 3 * HOUR, updatedAt: now - 3 * HOUR,
  },
];

/**
 * In-memory implementation so B can build screens before SQLite is ready.
 * Mirrors SqliteBookmarkRepository's behaviour (search, ordering, errors); no network.
 */
export class FakeBookmarkRepository implements BookmarkRepository {
  private items: Bookmark[] = SAMPLE_BOOKMARKS.map((b) => ({ ...b, tags: [...b.tags] }));
  private tags = new Set(SAMPLE_BOOKMARKS.flatMap((b) => b.tags));
  private readonly listeners = new Set<() => void>();
  private seq = 0;

  async list(query?: string, status?: Status): Promise<Bookmark[]> {
    const tokens = removeDiacritics(query ?? '').split(/\s+/).filter(Boolean);
    return this.items
      .filter((b) => !status || b.status === status)
      .filter((b) => {
        const text = buildSearchText(b);
        return tokens.every((t) => text.includes(t));
      })
      .sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? 1 : -1))
      .map(copy);
  }

  async get(id: string): Promise<Bookmark | null> {
    const b = this.items.find((x) => x.id === id);
    return b ? copy(b) : null;
  }

  async allTags(): Promise<string[]> {
    return [...this.tags].sort();
  }

  async createTag(name: string): Promise<string> {
    const tag = normalizeTag(name);
    if (!tag) throw new InvalidTagError();
    this.tags.add(tag);
    return tag;
  }

  async renameTag(oldName: string, newName: string): Promise<string> {
    const from = normalizeTag(oldName);
    const to = normalizeTag(newName);
    if (!to) throw new InvalidTagError();
    if (from !== to) {
      this.tags.delete(from);
      this.tags.add(to);
      for (const b of this.items) {
        if (b.tags.includes(from)) b.tags = normalizeTags(b.tags.map((t) => (t === from ? to : t))).sort();
      }
    }
    return to;
  }

  async removeTag(name: string): Promise<void> {
    const tag = normalizeTag(name);
    this.tags = new Set(libraryTagsAfterRemoval([...this.tags], tag, this.items.map((b) => b.tags)));
    for (const b of this.items) b.tags = withoutRemovedTag(b.tags, tag);
  }

  async add(input: NewBookmarkInput): Promise<Bookmark> {
    const url = input.file ? '' : normalizeUrl(input.url); // throws InvalidUrlError
    const ts = Date.now();
    const b: Bookmark = {
      id: `fake-${++this.seq}`, url, title: clean(input.title) ?? clean(input.file?.name), alias: clean(input.alias),
      thumbnailUrl: clean(input.thumbnailUrl), source: input.file ? 'device' : detectSource(url),
      ...(input.file ? { file: { ...input.file } } : {}),
      status: 'UNREAD', metadataStatus: input.file ? 'DONE' : 'PENDING',
      remindAt: null, tags: normalizeTags(input.tags).sort(), createdAt: ts, updatedAt: ts,
    };
    this.items.push(b);
    b.tags.forEach((t) => this.tags.add(t));
    return copy(b);
  }

  async update(id: string, input: UpdateBookmarkInput): Promise<void> {
    const b = this.mustFind(id);
    if (input.alias !== undefined) b.alias = clean(input.alias);
    if (input.thumbnailUrl !== undefined) b.thumbnailUrl = clean(input.thumbnailUrl);
    if (input.tags !== undefined) {
      b.tags = normalizeTags(input.tags).sort();
      b.tags.forEach((t) => this.tags.add(t));
    }
    b.updatedAt = Date.now();
  }

  async updateStatus(id: string, status: Status): Promise<void> {
    const b = this.mustFind(id);
    b.status = status;
    b.updatedAt = Date.now();
  }

  async setReminder(id: string, remindAt: number | null): Promise<void> {
    if (remindAt !== null && !Number.isFinite(remindAt)) {
      throw new RangeError('remindAt must be a finite epoch-millis number or null');
    }
    const b = this.mustFind(id);
    b.remindAt = remindAt;
    b.updatedAt = Date.now();
  }

  async remove(id: string): Promise<void> {
    this.items = this.items.filter((b) => b.id !== id);
  }

  async refreshPendingMetadata(): Promise<void> { /* no network in the fake */ }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  private mustFind(id: string): Bookmark {
    const b = this.items.find((x) => x.id === id);
    if (!b) throw new BookmarkNotFoundError(id);
    return b;
  }
}

function copy(b: Bookmark): Bookmark {
  return { ...b, tags: [...b.tags] };
}

function clean(v: string | null | undefined): string | null {
  const t = (v ?? '').trim();
  return t ? t : null;
}

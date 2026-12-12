import type { BookmarkRepository } from './BookmarkRepository';
import type {
  Bookmark, NewBookmarkInput, Status, UpdateBookmarkInput,
} from '../domain/types';

export class SqliteBookmarkRepository implements BookmarkRepository {
  async list(query?: string, status?: Status): Promise<Bookmark[]> {
    // TODO: LIKE on searchText (normalized query), filter status, join tags
    throw new Error('not implemented');
  }

  async get(id: string): Promise<Bookmark | null> {
    throw new Error('not implemented');
  }

  async allTags(): Promise<string[]> {
    throw new Error('not implemented');
  }

  async add(input: NewBookmarkInput): Promise<Bookmark> {
    // TODO: normalizeUrl -> detectSource -> uuid -> searchText
    //       INSERT bookmark (UNREAD, PENDING) + tags in one transaction
    throw new Error('not implemented');
  }

  async update(id: string, input: UpdateBookmarkInput): Promise<void> {
    // TODO: update alias/tags, recompute searchText
    throw new Error('not implemented');
  }

  async updateStatus(id: string, status: Status): Promise<void> {
    throw new Error('not implemented');
  }

  async setReminder(id: string, remindAt: number | null): Promise<void> {
    throw new Error('not implemented');
  }

  async remove(id: string): Promise<void> {
    throw new Error('not implemented');
  }

  async refreshPendingMetadata(): Promise<void> {
    // TODO: select PENDING/FAILED, limit concurrency (~3),
    //       skip if bookmark deleted meanwhile, apply result via applyMetadata()
    throw new Error('not implemented');
  }

  /** Single place that rewrites title/thumbnail/source/metadataStatus + searchText. */
  private async applyMetadata(id: string /* , result | failure */): Promise<void> {
    throw new Error('not implemented');
  }

  /** Single place that recomputes searchText (title + alias + tags). */
  private async recomputeSearchText(id: string): Promise<void> {
    throw new Error('not implemented');
  }
}

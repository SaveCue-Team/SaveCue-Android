import type {
  Bookmark, NewBookmarkInput, Status, UpdateBookmarkInput,
} from '../domain/types';

/** Contract handed to B (UI) and C (reminder/analytics). See decisions.md section 5. */
export interface BookmarkRepository {
  /** Newest first. `query` is matched against title + alias + tags, ignoring case and Vietnamese diacritics. */
  list(query?: string, status?: Status): Promise<Bookmark[]>;
  get(id: string): Promise<Bookmark | null>;
  /** Every tag, sorted, including tags no bookmark uses. */
  allTags(): Promise<string[]>;
  /** Idempotent. Resolves to the stored (normalized) name. Throws InvalidTagError when empty. */
  createTag(name: string): Promise<string>;
  /** Also renames it on every bookmark; merges if `newName` exists. Throws InvalidTagError when empty. */
  renameTag(oldName: string, newName: string): Promise<string>;
  /** Bookmarks that had no other tag get UNKNOWN_TAG (deleting UNKNOWN_TAG itself just clears it). Never deletes
   *  a bookmark. Idempotent. */
  removeTag(name: string): Promise<void>;

  /** Throws InvalidUrlError. Resolves as soon as the row is saved (never waits for the network). */
  add(input: NewBookmarkInput): Promise<Bookmark>;
  /** `alias`/`tags` undefined = leave unchanged; alias null or '' = clear; tags = replace all;
   *  thumbnailUrl null = clear. Throws BookmarkNotFoundError. */
  update(id: string, input: UpdateBookmarkInput): Promise<void>;
  /** Throws BookmarkNotFoundError. */
  updateStatus(id: string, status: Status): Promise<void>;
  /** Throws BookmarkNotFoundError. */ // C
  setReminder(id: string, remindAt: number | null): Promise<void>;
  /** Idempotent: removing a missing id is not an error. */
  remove(id: string): Promise<void>;

  /** Retry PENDING/FAILED metadata. Called on app open. */
  refreshPendingMetadata(): Promise<void>;

  /**
   * NEW (not in decisions.md section 5): called after a bookmark changes in the background
   * (metadata arrived/failed) so the store can reload. Returns an unsubscribe function.
   */
  subscribe(listener: () => void): () => void;
}
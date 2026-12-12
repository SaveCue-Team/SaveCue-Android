import type {
  Bookmark, NewBookmarkInput, Status, UpdateBookmarkInput,
} from '../domain/types';

/** Contract handed to B (UI) and C (reminder/analytics). See decisions.md section 5. */
export interface BookmarkRepository {
  list(query?: string, status?: Status): Promise<Bookmark[]>;
  get(id: string): Promise<Bookmark | null>;
  allTags(): Promise<string[]>;

  /** Throws InvalidUrlError. */
  add(input: NewBookmarkInput): Promise<Bookmark>;
  update(id: string, input: UpdateBookmarkInput): Promise<void>;
  updateStatus(id: string, status: Status): Promise<void>;
  setReminder(id: string, remindAt: number | null): Promise<void>; // C
  remove(id: string): Promise<void>;

  /** Retry PENDING/FAILED metadata. Called on app open. */
  refreshPendingMetadata(): Promise<void>;
}

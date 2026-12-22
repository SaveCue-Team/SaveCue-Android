export type Status = 'UNREAD' | 'IN_PROGRESS' | 'DONE';
/** 'device' = a file picked on the phone; such a bookmark has `file` set and an empty `url`. */
export type Source = 'youtube' | 'tiktok' | 'facebook' | 'web' | 'device';
export type MetadataStatus = 'PENDING' | 'DONE' | 'FAILED';

export interface BookmarkFile {
  uri: string;
  name: string;
  mimeType: string;
  kind: 'IMAGE' | 'DOCUMENT';
  size?: number;
}

export interface Bookmark {
  id: string;
  url: string;
  title: string | null;
  alias: string | null;
  thumbnailUrl: string | null;
  source: Source;
  /** Only for source 'device'. `uri` points at the app's own copy. */
  file?: BookmarkFile;
  status: Status;
  metadataStatus: MetadataStatus;
  remindAt: number | null;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface NewBookmarkInput {
  /** Ignored when `file` is set. */
  url: string;
  title?: string;
  alias?: string;
  tags?: string[];
  /** http(s) URL, or a file:/content: URI that is copied into app storage. Metadata never replaces it. */
  thumbnailUrl?: string | null;
  /** Copied into app storage; the picker's own URI stops working after a restart. */
  file?: BookmarkFile;
}

export interface UpdateBookmarkInput {
  alias?: string | null;
  tags?: string[];
  thumbnailUrl?: string | null;
}

/** Response of POST /metadata (decisions.md section 6) */
export interface MetadataResult {
  url: string;
  title: string | null;
  thumbnailUrl: string | null;
  source: Source;
}

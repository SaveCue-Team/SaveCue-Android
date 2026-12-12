export type Status = 'UNREAD' | 'IN_PROGRESS' | 'DONE';
export type Source = 'youtube' | 'tiktok' | 'facebook' | 'web';
export type MetadataStatus = 'PENDING' | 'DONE' | 'FAILED';

export interface Bookmark {
  id: string;
  url: string;
  title: string | null;
  alias: string | null;
  thumbnailUrl: string | null;
  source: Source;
  status: Status;
  metadataStatus: MetadataStatus;
  remindAt: number | null;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface NewBookmarkInput {
  url: string;
  title?: string;
  alias?: string;
  tags?: string[];
}

export interface UpdateBookmarkInput {
  alias?: string | null;
  tags?: string[];
}

/** Response of POST /metadata (decisions.md section 6) */
export interface MetadataResult {
  url: string;
  title: string | null;
  thumbnailUrl: string | null;
  source: Source;
}

export const CREATE_BOOKMARK_TABLE = `
CREATE TABLE IF NOT EXISTS bookmark (
  id             TEXT PRIMARY KEY NOT NULL,
  url            TEXT NOT NULL,
  title          TEXT,
  alias          TEXT,
  thumbnailUrl   TEXT,
  source         TEXT NOT NULL CHECK (source IN ('youtube','tiktok','facebook','web')),
  status         TEXT NOT NULL CHECK (status IN ('UNREAD','IN_PROGRESS','DONE')),
  metadataStatus TEXT NOT NULL CHECK (metadataStatus IN ('PENDING','DONE','FAILED')),
  remindAt       INTEGER,
  searchText     TEXT NOT NULL,
  createdAt      INTEGER NOT NULL,
  updatedAt      INTEGER NOT NULL
);`;

export const CREATE_TAG_TABLE = `
CREATE TABLE IF NOT EXISTS bookmark_tag (
  bookmarkId TEXT NOT NULL,
  tag        TEXT NOT NULL,
  PRIMARY KEY (bookmarkId, tag),
  FOREIGN KEY (bookmarkId) REFERENCES bookmark(id) ON DELETE CASCADE
);`;

export const CREATE_INDEXES = `
CREATE INDEX IF NOT EXISTS idx_bookmark_created        ON bookmark(createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_bookmark_status_created ON bookmark(status, createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_bookmark_metadata       ON bookmark(metadataStatus);
CREATE INDEX IF NOT EXISTS idx_tag_tag                 ON bookmark_tag(tag);
`;

/**
 * v2: device files, and tags that exist without a bookmark.
 * SQLite cannot alter a CHECK, so `bookmark` is rebuilt. `bookmark_tag` is parked in a temp table
 * first: with foreign keys ON, dropping `bookmark` would cascade and delete every tag link.
 */
export const REBUILD_FOR_FILES_AND_TAGS = `
CREATE TEMP TABLE bookmark_tag_backup AS SELECT bookmarkId, tag FROM bookmark_tag;
DROP TABLE bookmark_tag;

CREATE TABLE bookmark_v2 (
  id             TEXT PRIMARY KEY NOT NULL,
  url            TEXT NOT NULL,
  title          TEXT,
  alias          TEXT,
  thumbnailUrl   TEXT,
  source         TEXT NOT NULL CHECK (source IN ('youtube','tiktok','facebook','web','device')),
  status         TEXT NOT NULL CHECK (status IN ('UNREAD','IN_PROGRESS','DONE')),
  metadataStatus TEXT NOT NULL CHECK (metadataStatus IN ('PENDING','DONE','FAILED')),
  remindAt       INTEGER,
  searchText     TEXT NOT NULL,
  createdAt      INTEGER NOT NULL,
  updatedAt      INTEGER NOT NULL,
  fileUri        TEXT,
  fileName       TEXT,
  fileMimeType   TEXT,
  fileKind       TEXT CHECK (fileKind IN ('IMAGE','DOCUMENT')),
  fileSize       INTEGER,
  CHECK ((source = 'device') = (fileUri IS NOT NULL))
);
INSERT INTO bookmark_v2 (id, url, title, alias, thumbnailUrl, source, status, metadataStatus,
                         remindAt, searchText, createdAt, updatedAt)
  SELECT id, url, title, alias, thumbnailUrl, source, status, metadataStatus,
         remindAt, searchText, createdAt, updatedAt FROM bookmark;
DROP TABLE bookmark;
ALTER TABLE bookmark_v2 RENAME TO bookmark;

CREATE TABLE tag (name TEXT PRIMARY KEY NOT NULL);
INSERT INTO tag (name) SELECT DISTINCT tag FROM bookmark_tag_backup;
${CREATE_TAG_TABLE}
INSERT INTO bookmark_tag (bookmarkId, tag) SELECT bookmarkId, tag FROM bookmark_tag_backup;
DROP TABLE bookmark_tag_backup;
${CREATE_INDEXES}
`;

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
export const CREATE_BOOKMARK_TABLE = `
CREATE TABLE IF NOT EXISTS bookmark (
  id TEXT PRIMARY KEY NOT NULL,
  url TEXT NOT NULL,
  title TEXT,
  alias TEXT,
  thumbnailUrl TEXT,
  source TEXT NOT NULL,
  status TEXT NOT NULL,
  metadataStatus TEXT NOT NULL,
  remindAt INTEGER,
  searchText TEXT NOT NULL,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);`;

export const CREATE_TAG_TABLE = `
CREATE TABLE IF NOT EXISTS bookmark_tag (
  bookmarkId TEXT NOT NULL,
  tag TEXT NOT NULL,
  PRIMARY KEY (bookmarkId, tag),
  FOREIGN KEY (bookmarkId) REFERENCES bookmark(id) ON DELETE CASCADE
);`;

// TODO: indexes (status, createdAt, searchText) if needed

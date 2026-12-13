import type { Db, SqlParam } from '../db/types';
import { BookmarkNotFoundError } from '../domain/errors';
import { buildSearchText, normalizeTags, removeDiacritics } from '../domain/normalize';
import { detectSource } from '../domain/sourceDetector';
import type {
  Bookmark, MetadataResult, NewBookmarkInput, Source, Status, UpdateBookmarkInput,
} from '../domain/types';
import { normalizeUrl } from '../domain/urlParser';
import type { BookmarkRepository } from './BookmarkRepository';

export interface RepositoryDeps {
  /** Lazy so the repository can be constructed before initDatabase() resolves. */
  db: () => Db;
  newId: () => string;
  now?: () => number;
  /** null/undefined = metadata stays PENDING (no network). */
  fetchMetadata?: ((url: string) => Promise<MetadataResult>) | null;
  /** Max parallel metadata requests in refreshPendingMetadata (default 3). */
  concurrency?: number;
}

interface BookmarkRow {
  id: string;
  url: string;
  title: string | null;
  alias: string | null;
  thumbnailUrl: string | null;
  source: Source;
  status: Status;
  metadataStatus: Bookmark['metadataStatus'];
  remindAt: number | null;
  createdAt: number;
  updatedAt: number;
}

const COLUMNS =
  'id, url, title, alias, thumbnailUrl, source, status, metadataStatus, remindAt, createdAt, updatedAt';
const SOURCES: readonly string[] = ['youtube', 'tiktok', 'facebook', 'web'];
const IN_CHUNK = 500; // stay well under SQLite's bound-variable limit

export class SqliteBookmarkRepository implements BookmarkRepository {
  private readonly listeners = new Set<() => void>();
  private readonly inFlight = new Map<string, Promise<void>>();

  constructor(private readonly deps: RepositoryDeps) {}

  // ------------------------------------------------------------------ reads

  async list(query?: string, status?: Status): Promise<Bookmark[]> {
    const where: string[] = [];
    const params: SqlParam[] = [];

    // Every word must match (AND). Query is normalised exactly like searchText.
    for (const token of removeDiacritics(query ?? '').split(/\s+/).filter(Boolean)) {
      where.push(`searchText LIKE ? ESCAPE '\\'`);
      params.push(`%${escapeLike(token)}%`);
    }
    if (status) {
      where.push('status = ?');
      params.push(status);
    }

    const sql =
      `SELECT ${COLUMNS} FROM bookmark` +
      (where.length ? ` WHERE ${where.join(' AND ')}` : '') +
      ' ORDER BY createdAt DESC, id DESC';

    const db = this.deps.db();
    const rows = await db.getAllAsync<BookmarkRow>(sql, params);
    const tags = await loadTags(db, rows.map((r) => r.id));
    return rows.map((r) => toBookmark(r, tags.get(r.id) ?? []));
  }

  async get(id: string): Promise<Bookmark | null> {
    const db = this.deps.db();
    const row = await db.getFirstAsync<BookmarkRow>(
      `SELECT ${COLUMNS} FROM bookmark WHERE id = ?`, [id],
    );
    if (!row) return null;
    const tags = await loadTags(db, [id]);
    return toBookmark(row, tags.get(id) ?? []);
  }

  async allTags(): Promise<string[]> {
    const rows = await this.deps.db().getAllAsync<{ tag: string }>(
      'SELECT DISTINCT tag FROM bookmark_tag ORDER BY tag',
    );
    return rows.map((r) => r.tag);
  }

  // ----------------------------------------------------------------- writes

  async add(input: NewBookmarkInput): Promise<Bookmark> {
    const url = normalizeUrl(input.url); // throws InvalidUrlError before touching the DB
    const source = detectSource(url);
    const title = cleanText(input.title);
    const alias = cleanText(input.alias);
    const tags = normalizeTags(input.tags).sort();
    const id = this.deps.newId();
    const ts = this.now();
    const searchText = buildSearchText({ title, alias, tags });

    await this.deps.db().withTransactionAsync(async (tx) => {
      await tx.runAsync(
        `INSERT INTO bookmark (${COLUMNS}, searchText)
         VALUES (?, ?, ?, ?, NULL, ?, 'UNREAD', 'PENDING', NULL, ?, ?, ?)`,
        [id, url, title, alias, source, ts, ts, searchText],
      );
      await insertTags(tx, id, tags);
    });

    // T-09: row is already safe on disk; the network part must never block or fail the save.
    void this.startMetadataSync(id);

    return {
      id, url, title, alias, thumbnailUrl: null, source,
      status: 'UNREAD', metadataStatus: 'PENDING', remindAt: null,
      tags, createdAt: ts, updatedAt: ts,
    };
  }

  async update(id: string, input: UpdateBookmarkInput): Promise<void> {
    await this.deps.db().withTransactionAsync(async (tx) => {
      const row = await tx.getFirstAsync<{ alias: string | null }>(
        'SELECT alias FROM bookmark WHERE id = ?', [id],
      );
      if (!row) throw new BookmarkNotFoundError(id);

      const alias = input.alias === undefined ? row.alias : cleanText(input.alias);
      await tx.runAsync('UPDATE bookmark SET alias = ?, updatedAt = ? WHERE id = ?', [
        alias, this.now(), id,
      ]);

      if (input.tags !== undefined) {
        await tx.runAsync('DELETE FROM bookmark_tag WHERE bookmarkId = ?', [id]);
        await insertTags(tx, id, normalizeTags(input.tags));
      }
      await this.recomputeSearchText(tx, id);
    });
  }

  async updateStatus(id: string, status: Status): Promise<void> {
    const r = await this.deps.db().runAsync(
      'UPDATE bookmark SET status = ?, updatedAt = ? WHERE id = ?', [status, this.now(), id],
    );
    if (r.changes === 0) throw new BookmarkNotFoundError(id);
  }

  async setReminder(id: string, remindAt: number | null): Promise<void> {
    if (remindAt !== null && !Number.isFinite(remindAt)) {
      throw new RangeError('remindAt must be a finite epoch-millis number or null');
    }
    const r = await this.deps.db().runAsync(
      'UPDATE bookmark SET remindAt = ?, updatedAt = ? WHERE id = ?', [remindAt, this.now(), id],
    );
    if (r.changes === 0) throw new BookmarkNotFoundError(id);
  }

  async remove(id: string): Promise<void> {
    await this.deps.db().withTransactionAsync(async (tx) => {
      // Explicit: the transaction connection may not enforce FK cascade.
      await tx.runAsync('DELETE FROM bookmark_tag WHERE bookmarkId = ?', [id]);
      await tx.runAsync('DELETE FROM bookmark WHERE id = ?', [id]);
    });
  }

  // --------------------------------------------------------------- metadata

  async refreshPendingMetadata(): Promise<void> {
    const rows = await this.deps.db().getAllAsync<{ id: string }>(
      `SELECT id FROM bookmark WHERE metadataStatus IN ('PENDING', 'FAILED') ORDER BY createdAt DESC`,
    );
    const ids = rows.map((r) => r.id);
    const limit = Math.max(1, this.deps.concurrency ?? 3);

    let next = 0;
    const worker = async () => {
      while (next < ids.length) await this.startMetadataSync(ids[next++]);
    };
    await Promise.all(Array.from({ length: Math.min(limit, ids.length) }, worker));
  }

  /** Subscribe to background changes (metadata arrived / failed). */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Resolves when no background metadata work is running. Mainly for tests. */
  async whenIdle(): Promise<void> {
    while (this.inFlight.size > 0) await Promise.allSettled([...this.inFlight.values()]);
  }

  /** At most one sync per bookmark at a time (add() and refresh may race). Never rejects. */
  private startMetadataSync(id: string): Promise<void> {
    const running = this.inFlight.get(id);
    if (running) return running;

    const p = this.syncMetadata(id).finally(() => this.inFlight.delete(id));
    this.inFlight.set(id, p);
    return p;
  }

  private async syncMetadata(id: string): Promise<void> {
    const fetcher = this.deps.fetchMetadata;
    if (!fetcher) return;

    try {
      const row = await this.deps.db().getFirstAsync<{ url: string }>(
        'SELECT url FROM bookmark WHERE id = ?', [id],
      );
      if (!row) return; // deleted before we started

      let result: MetadataResult | null = null;
      try {
        result = await fetcher(row.url);
      } catch {
        result = null; // network, timeout or non-200: all mean FAILED (T-09)
      }

      const changed = result
        ? await this.applyMetadata(id, result)
        : await this.markMetadataFailed(id);
      if (changed) this.notify();
    } catch {
      // DB error: leave the row as is; the next app open retries.
    }
  }

  /** Single place that writes fetched metadata. Existing title wins (e.g. from EXTRA_SUBJECT). */
  private async applyMetadata(id: string, r: MetadataResult): Promise<boolean> {
    const source = SOURCES.includes(r.source) ? r.source : null;
    let changed = false;

    await this.deps.db().withTransactionAsync(async (tx) => {
      const res = await tx.runAsync(
        `UPDATE bookmark
            SET title = COALESCE(title, ?),
                thumbnailUrl = COALESCE(?, thumbnailUrl),
                source = COALESCE(?, source),
                metadataStatus = 'DONE',
                updatedAt = ?
          WHERE id = ?`,
        [cleanText(r.title), cleanText(r.thumbnailUrl), source, this.now(), id],
      );
      if (res.changes === 0) return; // deleted while the request was in flight
      await this.recomputeSearchText(tx, id);
      changed = true;
    });
    return changed;
  }

  /** PENDING -> FAILED only; a FAILED row stays FAILED silently (no repeated notifications). */
  private async markMetadataFailed(id: string): Promise<boolean> {
    const r = await this.deps.db().runAsync(
      `UPDATE bookmark SET metadataStatus = 'FAILED' WHERE id = ? AND metadataStatus = 'PENDING'`,
      [id],
    );
    return r.changes > 0;
  }

  // ---------------------------------------------------------------- helpers

  /** Single place that recomputes searchText (title + alias + tags). Call inside the same tx as the change. */
  private async recomputeSearchText(tx: Db, id: string): Promise<void> {
    const row = await tx.getFirstAsync<{ title: string | null; alias: string | null }>(
      'SELECT title, alias FROM bookmark WHERE id = ?', [id],
    );
    if (!row) return;
    const tags = (await loadTags(tx, [id])).get(id) ?? [];
    await tx.runAsync('UPDATE bookmark SET searchText = ? WHERE id = ?', [
      buildSearchText({ title: row.title, alias: row.alias, tags }), id,
    ]);
  }

  private now(): number {
    return (this.deps.now ?? Date.now)();
  }

  private notify(): void {
    for (const l of [...this.listeners]) {
      try { l(); } catch { /* a bad listener must not break the others */ }
    }
  }
}

// ------------------------------------------------------------ module helpers

function cleanText(v: string | null | undefined): string | null {
  const t = (v ?? '').trim();
  return t ? t : null;
}

function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, '\\$&');
}

async function insertTags(tx: Db, id: string, tags: string[]): Promise<void> {
  for (const tag of tags) {
    await tx.runAsync('INSERT OR IGNORE INTO bookmark_tag (bookmarkId, tag) VALUES (?, ?)', [id, tag]);
  }
}

async function loadTags(db: Db, ids: string[]): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  for (let i = 0; i < ids.length; i += IN_CHUNK) {
    const chunk = ids.slice(i, i + IN_CHUNK);
    const rows = await db.getAllAsync<{ bookmarkId: string; tag: string }>(
      `SELECT bookmarkId, tag FROM bookmark_tag
        WHERE bookmarkId IN (${chunk.map(() => '?').join(',')}) ORDER BY tag`,
      chunk,
    );
    for (const r of rows) {
      const list = map.get(r.bookmarkId);
      if (list) list.push(r.tag);
      else map.set(r.bookmarkId, [r.tag]);
    }
  }
  return map;
}

function toBookmark(row: BookmarkRow, tags: string[]): Bookmark {
  return {
    id: row.id, url: row.url, title: row.title, alias: row.alias,
    thumbnailUrl: row.thumbnailUrl, source: row.source, status: row.status,
    metadataStatus: row.metadataStatus, remindAt: row.remindAt,
    tags, createdAt: row.createdAt, updatedAt: row.updatedAt,
  };
}
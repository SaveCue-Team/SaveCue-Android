/** Lowercase + strip Vietnamese diacritics (NFD, đ -> d). (T-10) */
export function removeDiacritics(input: string): string {
  return input
    .toLowerCase() // first, so "Đ" becomes "đ"
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

/** Build the `searchText` column = title + alias + tags, diacritics-free. */
export function buildSearchText(parts: {
  title?: string | null;
  alias?: string | null;
  tags?: string[];
}): string {
  const joined = [parts.title, parts.alias, ...(parts.tags ?? [])]
    .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
    .join(' ');
  return removeDiacritics(joined).replace(/\s+/g, ' ').trim();
}

/**
 * Stored form of ONE tag: trimmed, inner whitespace collapsed, lowercase.
 * Diacritics are kept for display (decisions.md section 4); only searchText strips them.
 */
export function normalizeTag(tag: string): string {
  return tag.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Normalize a list of tags: drop empties, deduplicate, keep first-seen order. */
export function normalizeTags(tags: string[] | undefined): string[] {
  const seen = new Set<string>();
  for (const t of tags ?? []) {
    const n = normalizeTag(t);
    if (n) seen.add(n);
  }
  return [...seen];
}
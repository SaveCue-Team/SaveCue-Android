/** Given to bookmarks whose only tag was deleted, so they stay findable by tag. (docs/proposals.md P-32) */
export const UNKNOWN_TAG = 'unknown';

/** What a bookmark gets when its only tag is deleted; null = nothing (deleting UNKNOWN_TAG itself must not bring it back). */
export function replacementForRemovedTag(name: string): string | null {
  return name === UNKNOWN_TAG ? null : UNKNOWN_TAG;
}

/** Drop a deleted tag; a bookmark left without any tag gets the replacement. Lists without it are returned as is. */
export function withoutRemovedTag(tags: string[], removed: string): string[] {
  if (!tags.includes(removed)) return tags;
  const rest = tags.filter((t) => t !== removed);
  const replacement = replacementForRemovedTag(removed);
  return rest.length === 0 && replacement !== null ? [replacement] : rest;
}

/** The library's tag list after a deletion: UNKNOWN_TAG joins it only when some bookmark (`bookmarkTags`) needs it. */
export function libraryTagsAfterRemoval(tags: string[], removed: string, bookmarkTags: string[][]): string[] {
  const rest = tags.filter((t) => t !== removed);
  const needsUnknown = bookmarkTags.some((t) => t.includes(removed) && withoutRemovedTag(t, removed).includes(UNKNOWN_TAG));
  return needsUnknown && !rest.includes(UNKNOWN_TAG) ? [...rest, UNKNOWN_TAG] : rest;
}

import type { Bookmark } from '../src/types/bookmark';
import { countActiveFilters, filterBookmarks, NO_FILTERS, toggleOption } from '../src/utils/bookmarkFilters';

const make = (id: string, over: Partial<Bookmark>): Bookmark => ({
  id, url: `https://example.com/${id}`, title: id, alias: null, thumbnailUrl: null, source: 'web',
  status: 'UNREAD', remindAt: null, tags: [], createdAt: 1, contentType: 'ARTICLE', ...over,
});
const ALL = [
  make('a', { tags: ['nấu ăn'] }),
  make('b', { source: 'youtube', contentType: 'VIDEO', status: 'DONE', tags: ['react', 'nấu ăn'] }),
  make('c', { source: 'tiktok', contentType: 'VIDEO', alias: 'Mẹo' }),
];
const ids = (query: string, filters = {}) =>
  filterBookmarks(ALL, query, { ...NO_FILTERS, ...filters }).map((b) => b.id);

test('no selected option shows every bookmark', () => {
  expect(ids('')).toEqual(['a', 'b', 'c']);
  expect(countActiveFilters(NO_FILTERS)).toBe(0);
});

test('toggling selects, then deselects back to everything', () => {
  const on = toggleOption<'VIDEO'>([], 'VIDEO');
  expect(on).toEqual(['VIDEO']);
  expect(ids('', { types: on })).toEqual(['b', 'c']);
  const off = toggleOption(on, 'VIDEO');
  expect(off).toEqual([]);
  expect(ids('', { types: off })).toEqual(['a', 'b', 'c']);
});

test('options are OR inside a category, AND across categories and search', () => {
  expect(ids('', { sources: ['youtube', 'tiktok'] })).toEqual(['b', 'c']);
  expect(ids('', { sources: ['youtube', 'tiktok'], statuses: ['UNREAD'] })).toEqual(['c']);
  expect(ids('', { tags: ['nấu ăn', 'react'], types: ['ARTICLE'] })).toEqual(['a']);
  expect(ids('youtube', { tags: ['nấu ăn'] })).toEqual(['b']);
  expect(ids(' MẸO ')).toEqual(['c']);
  expect(countActiveFilters({ types: ['VIDEO'], sources: ['web', 'device'], statuses: [], tags: ['x'] })).toBe(4);
});

import { buildBookmark, createBookmarkDraft } from '../src/utils/bookmarkDraft';

const draftFor = (url: string, title: string) => ({ ...createBookmarkDraft({ url }), title });

test('a placeholder title from the URL is not stored, so metadata can fill the real title', () => {
  expect(buildBookmark(draftFor('https://www.facebook.com/share/v/1Bwxg9HByr/', '')).title).toBeNull();
  expect(buildBookmark(draftFor('https://www.facebook.com/share/v/1Bwxg9HByr/', '1Bwxg9HByr')).title).toBeNull();
});

test('a title typed by the user or fetched from the page is stored', () => {
  expect(buildBookmark(draftFor('https://www.facebook.com/share/v/1Bwxg9HByr/', 'Bài về ZZZ')).title).toBe('Bài về ZZZ');
});

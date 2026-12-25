import {
  applyBookmarkMetadata, buildBookmark, changeDraftForUrl, changeDraftUrl, createBookmarkDraft,
} from '../src/utils/bookmarkDraft';
import { isDisplayableImageUri } from '../src/utils/imageUri';

const URL_A = 'https://example.com/my-article';
const metadata = { url: URL_A, title: 'Server', thumbnailUrl: 'https://e.com/t.png', source: 'web' as const };

test('metadata fills untouched fields only', () => {
  const empty = createBookmarkDraft({ url: URL_A });
  expect(applyBookmarkMetadata(empty, metadata)).toMatchObject({ title: 'Server', thumbnailUrl: 'https://e.com/t.png' });

  const edited = {
    ...empty, title: 'Mine', keepTitle: true, source: 'youtube' as const, keepSource: true,
    thumbnailUrl: 'https://me.com/x.png', thumbnailKind: 'remote' as const,
  };
  expect(applyBookmarkMetadata(edited, metadata)).toEqual(edited);
});

test('a title sent by the sharing app is kept, a title the user cleared is filled again', () => {
  const shared = createBookmarkDraft({ url: URL_A, title: 'Subject' });
  expect(applyBookmarkMetadata(shared, metadata)).toMatchObject({ title: 'Subject', thumbnailUrl: 'https://e.com/t.png' });
  expect(applyBookmarkMetadata({ ...shared, title: ' ' }, metadata).title).toBe('Server');
});

test('a result for another URL is ignored', () => {
  const draft = changeDraftUrl(createBookmarkDraft({ url: URL_A }), 'https://example.com/other');
  expect(changeDraftForUrl(draft, URL_A, (d) => applyBookmarkMetadata(d, metadata))).toBe(draft);
});

test('links are saved without a title; no guessed title is stored while metadata is pending', () => {
  const draft = createBookmarkDraft({ url: URL_A });
  expect(buildBookmark(draft, { metadataPending: true }).title).toBeNull();
  expect(buildBookmark(draft).title).toBeNull();
  expect(buildBookmark(createBookmarkDraft({ url: 'https://youtu.be/abc123' })).url).toBe('https://youtu.be/abc123');
  expect(buildBookmark(createBookmarkDraft({ url: 'https://www.youtube.com/watch?v=1' })).title).toBeNull();
  expect(() => buildBookmark(createBookmarkDraft({ url: 'nope' }))).toThrow();
});

test('only web, app-storage and inline images are displayable', () => {
  for (const uri of ['https://e.com/a.png', 'file:///app/a.png', 'content://x/1', 'data:image/png;base64,AA']) {
    expect(isDisplayableImageUri(uri)).toBe(true);
  }
  for (const uri of [null, '', 'not a url', 'javascript:1']) expect(isDisplayableImageUri(uri)).toBe(false);
});

const draftFor = (url: string, title: string) => ({ ...createBookmarkDraft({ url }), title });

test('a placeholder title from the URL is not stored, so metadata can fill the real title', () => {
  expect(buildBookmark(draftFor('https://www.facebook.com/share/v/1Bwxg9HByr/', '')).title).toBeNull();
  expect(buildBookmark(draftFor('https://www.facebook.com/share/v/1Bwxg9HByr/', 'Bookmark Facebook 1Bwxg9HByr')).title).toBeNull();
});

test('a title typed by the user or fetched from the page is stored', () => {
  expect(buildBookmark(draftFor('https://www.facebook.com/share/v/1Bwxg9HByr/', 'Bài về ZZZ')).title).toBe('Bài về ZZZ');
});

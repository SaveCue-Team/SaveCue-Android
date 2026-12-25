import { getUrlFallbackTitle } from '../src/utils/bookmarkTitle';

test('the placeholder is "Bookmark <source> <id>" (backlog N2)', () => {
  expect(getUrlFallbackTitle('https://www.facebook.com/share/v/1Bwxg9HByr/')).toBe('Bookmark Facebook 1Bwxg9HByr');
  expect(getUrlFallbackTitle('https://www.youtube.com/watch?v=dQw4w9WgXcQ&si=abc')).toBe('Bookmark YouTube dQw4w9WgXcQ');
  expect(getUrlFallbackTitle('https://youtu.be/dQw4w9WgXcQ')).toBe('Bookmark YouTube dQw4w9WgXcQ');
  expect(getUrlFallbackTitle('https://www.tiktok.com/@user/video/7300000000000000000')).toBe('Bookmark TikTok 7300000000000000000');
  expect(getUrlFallbackTitle('https://vnexpress.net/bai-viet-123.html')).toBe('Bookmark Web bai-viet-123');
});

test('a link without a path falls back to the host; invalid input has no placeholder', () => {
  expect(getUrlFallbackTitle('https://www.example.com/')).toBe('Bookmark Web example.com');
  expect(getUrlFallbackTitle('example.com')).toBe('Bookmark Web example.com');
  expect(getUrlFallbackTitle('uvjv')).toBeNull();
  expect(getUrlFallbackTitle('')).toBeNull();
});

test('very long ids are shortened', () => {
  expect(getUrlFallbackTitle(`https://example.com/${'a'.repeat(60)}`)).toBe(`Bookmark Web ${'a'.repeat(32)}…`);
});

test('Facebook ids come from the id parameter, not the page type in the path', () => {
  expect(getUrlFallbackTitle('https://www.facebook.com/permalink.php?story_fbid=987654321&id=100000123')).toBe('Bookmark Facebook 987654321');
  expect(getUrlFallbackTitle('https://www.facebook.com/photo/?fbid=1122334455&set=a.1')).toBe('Bookmark Facebook 1122334455');
  expect(getUrlFallbackTitle('https://www.facebook.com/watch?v=1234567890123456')).toBe('Bookmark Facebook 1234567890123456');
  expect(getUrlFallbackTitle('https://fb.watch/abcDEF123/')).toBe('Bookmark Facebook abcDEF123');
  expect(getUrlFallbackTitle('https://www.facebook.com/reel/1234567890123456')).toBe('Bookmark Facebook 1234567890123456');
});

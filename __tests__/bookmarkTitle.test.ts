import { getPlaceholderTitle, isPlaceholderTitle } from '../src/utils/bookmarkTitle';

test('the placeholder is "Bookmark <source> <n>" (backlog N2)', () => {
  expect(getPlaceholderTitle('facebook', 3)).toBe('Bookmark Facebook 3');
  expect(getPlaceholderTitle('youtube', 1)).toBe('Bookmark YouTube 1');
  expect(getPlaceholderTitle('web', 12)).toBe('Bookmark Web 12');
});

test('only the exact placeholder form is recognised', () => {
  expect(isPlaceholderTitle('Bookmark Facebook 3')).toBe(true);
  expect(isPlaceholderTitle(' Bookmark TikTok 10 ')).toBe(true);
  expect(isPlaceholderTitle('Bookmark Facebook')).toBe(false);
  expect(isPlaceholderTitle('Bookmark Facebook hay')).toBe(false);
  expect(isPlaceholderTitle('Mẹo học N4')).toBe(false);
});

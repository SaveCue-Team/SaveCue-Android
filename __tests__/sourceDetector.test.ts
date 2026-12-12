import { detectSource } from '../src/domain/sourceDetector';

describe('detectSource', () => {
  it.each([
    ['https://www.youtube.com/watch?v=a', 'youtube'],
    ['https://m.youtube.com/watch?v=a', 'youtube'],
    ['https://youtu.be/a', 'youtube'],
    ['https://vm.tiktok.com/abc', 'tiktok'],
    ['https://www.tiktok.com/@u/video/1', 'tiktok'],
    ['https://www.facebook.com/watch/?v=1', 'facebook'],
    ['https://fb.watch/abc', 'facebook'],
    ['https://example.com/a', 'web'],
  ])('%s -> %s', (url, expected) => {
    expect(detectSource(url)).toBe(expected);
  });

  it('does not match lookalike domains', () => {
    expect(detectSource('https://notyoutube.com/x')).toBe('web');
    expect(detectSource('https://youtube.com.evil.io/x')).toBe('web');
  });

  it('falls back to web for unparsable input', () => {
    expect(detectSource('not a url')).toBe('web');
  });
});
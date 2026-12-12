import { InvalidUrlError } from '../src/domain/errors';
import { extractFirstUrl, isValidHttpUrl, normalizeUrl } from '../src/domain/urlParser';

describe('extractFirstUrl', () => {
  it('picks the first http(s) URL in mixed text', () => {
    expect(extractFirstUrl('Xem cái này nè https://youtu.be/abc rất hay https://b.com'))
      .toBe('https://youtu.be/abc');
  });
  it('returns null when there is no URL', () => {
    expect(extractFirstUrl('không có link')).toBeNull();
    expect(extractFirstUrl('ftp://x.com')).toBeNull();
    expect(extractFirstUrl('')).toBeNull();
  });
  it('strips trailing punctuation', () => {
    expect(extractFirstUrl('Xem: https://a.com/x.')).toBe('https://a.com/x');
    expect(extractFirstUrl('(https://a.com/x)')).toBe('https://a.com/x');
  });
  it('keeps balanced parentheses', () => {
    expect(extractFirstUrl('https://en.wikipedia.org/wiki/Foo_(bar)'))
      .toBe('https://en.wikipedia.org/wiki/Foo_(bar)');
  });
  it('handles multi-line shares', () => {
    expect(extractFirstUrl('Tiêu đề video\nhttps://www.tiktok.com/@u/video/1')).toBe(
      'https://www.tiktok.com/@u/video/1',
    );
  });
});

describe('normalizeUrl', () => {
  it('lowercases host, drops fragment and trailing slash', () => {
    expect(normalizeUrl(' HTTPS://Example.COM/Path/#top ')).toBe('https://example.com/Path');
    expect(normalizeUrl('https://example.com/')).toBe('https://example.com');
  });
  it('removes default port, keeps custom port', () => {
    expect(normalizeUrl('https://a.com:443/x')).toBe('https://a.com/x');
    expect(normalizeUrl('http://a.com:8080/x')).toBe('http://a.com:8080/x');
  });
  it('removes userinfo', () => {
    expect(normalizeUrl('https://user:pw@a.com/x')).toBe('https://a.com/x');
  });
  it('removes utm_* and click ids on any site', () => {
    expect(normalizeUrl('https://a.com/p?id=1&utm_source=x&fbclid=y')).toBe('https://a.com/p?id=1');
  });
  it('keeps YouTube v= and drops si/feature', () => {
    expect(normalizeUrl('https://www.youtube.com/watch?v=abc&si=zzz&feature=share'))
      .toBe('https://www.youtube.com/watch?v=abc');
    expect(normalizeUrl('https://youtu.be/abc?si=zzz')).toBe('https://youtu.be/abc');
  });
  it('keeps `si` on non-YouTube sites', () => {
    expect(normalizeUrl('https://a.com/p?si=1')).toBe('https://a.com/p?si=1');
  });
  it('drops the whole query on TikTok', () => {
    expect(normalizeUrl('https://www.tiktok.com/@u/video/1?is_from_webapp=1&_r=1'))
      .toBe('https://www.tiktok.com/@u/video/1');
  });
  it('keeps Facebook v= and drops mibextid', () => {
    expect(normalizeUrl('https://www.facebook.com/watch/?v=123&mibextid=abc'))
      .toBe('https://www.facebook.com/watch?v=123');
  });
  it('throws InvalidUrlError on bad input', () => {
    for (const bad of ['', 'abc', 'ftp://a.com', 'https://', 'https://localhost x', 'https://nodot', 'javascript:alert(1)']) {
      expect(() => normalizeUrl(bad)).toThrow(InvalidUrlError);
    }
  });
});

describe('isValidHttpUrl', () => {
  it('accepts http(s) URLs and localhost', () => {
    expect(isValidHttpUrl('https://a.com')).toBe(true);
    expect(isValidHttpUrl('http://localhost:3000/x')).toBe(true);
  });
  it('rejects garbage', () => {
    expect(isValidHttpUrl('hello')).toBe(false);
  });
});
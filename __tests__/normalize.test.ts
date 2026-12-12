import { buildSearchText, normalizeTag, normalizeTags, removeDiacritics } from '../src/domain/normalize';

describe('removeDiacritics', () => {
  it('strips Vietnamese diacritics and lowercases', () => {
    expect(removeDiacritics('Nấu ăn')).toBe('nau an');
    expect(removeDiacritics('Thể dục buổi sáng')).toBe('the duc buoi sang');
  });
  it('maps đ/Đ to d', () => {
    expect(removeDiacritics('Đường đi')).toBe('duong di');
  });
  it('leaves ASCII alone', () => {
    expect(removeDiacritics('React Native')).toBe('react native');
  });
});

describe('buildSearchText', () => {
  it('joins title + alias + tags, normalized', () => {
    expect(buildSearchText({ title: 'Món Ngon', alias: 'Nấu ăn', tags: ['cuối tuần'] }))
      .toBe('mon ngon nau an cuoi tuan');
  });
  it('skips null/empty parts and collapses whitespace', () => {
    expect(buildSearchText({ title: null, alias: '  ', tags: [] })).toBe('');
    expect(buildSearchText({ title: 'a   b', tags: undefined })).toBe('a b');
  });
});

describe('normalizeTag / normalizeTags', () => {
  it('lowercases, trims and collapses inner spaces', () => {
    expect(normalizeTag('  Nấu   Ăn ')).toBe('nấu ăn');
  });
  it('dedupes and drops empties, keeping order', () => {
    expect(normalizeTags(['A', ' a ', '', 'b'])).toEqual(['a', 'b']);
    expect(normalizeTags(undefined)).toEqual([]);
  });
});
import { safeFileName } from '../src/files/safeFileName';

it.each([
  ['Bài giảng 1.pdf', 'Bài giảng 1.pdf'],
  ['../../etc/passwd', '_.._etc_passwd'],
  ['a/b%2Fc#1?.png', 'a_b_2Fc_1_.png'],
  ['..', 'file'],
  [undefined, 'file'],
])('%s -> %s', (input, expected) => {
  expect(safeFileName(input)).toBe(expected);
});

it('shortens long names but keeps the extension', () => {
  const name = safeFileName(`${'a'.repeat(300)}.pdf`);
  expect(name).toHaveLength(80);
  expect(name.endsWith('.pdf')).toBe(true);
});

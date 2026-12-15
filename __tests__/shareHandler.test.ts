import { parseSharedContent } from '../src/share/shareHandler';

describe('parseSharedContent', () => {
  it('takes the first URL from text mixed with words', () => {
    expect(parseSharedContent({ text: 'Xem video này https://youtu.be/abc?si=x hay lắm' }))
      .toEqual({ ok: true, url: 'https://youtu.be/abc?si=x' });
  });

  it('returns the subject as a title hint, without URLs', () => {
    expect(parseSharedContent({
      text: 'https://www.youtube.com/watch?v=abc',
      subject: '  Nấu ăn   cuối tuần https://youtu.be/abc ',
    })).toEqual({ ok: true, url: 'https://www.youtube.com/watch?v=abc', subject: 'Nấu ăn cuối tuần' });
  });

  it('drops a subject that is only the URL', () => {
    expect(parseSharedContent({ text: 'https://a.com/x', subject: 'https://a.com/x' }))
      .toEqual({ ok: true, url: 'https://a.com/x' });
  });

  it('falls back to a URL in the subject', () => {
    expect(parseSharedContent({ text: 'không có link', subject: 'Bài viết https://a.com/x' }))
      .toEqual({ ok: true, url: 'https://a.com/x', subject: 'Bài viết' });
  });

  it('reports no_url', () => {
    expect(parseSharedContent({ text: 'chỉ có chữ' })).toEqual({ ok: false, reason: 'no_url' });
    expect(parseSharedContent({ text: null, subject: null })).toEqual({ ok: false, reason: 'no_url' });
  });

  it('caps a very long subject', () => {
    const r = parseSharedContent({ text: 'https://a.com', subject: 'x'.repeat(1000) });
    expect(r.ok && r.subject?.length).toBe(300);
  });
});

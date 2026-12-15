import { appDeepLink, youtubeVideoId } from '../src/domain/appLinks';
import { createOpenContent, type OpenContentDeps } from '../src/linking/openContent';

const ID = 'dQw4w9WgXcQ';

describe('youtubeVideoId', () => {
  it.each([
    [`https://www.youtube.com/watch?v=${ID}`],
    [`https://m.youtube.com/watch?feature=x&v=${ID}`],
    [`https://youtu.be/${ID}`],
    [`https://www.youtube.com/shorts/${ID}`],
    [`https://www.youtube.com/live/${ID}`],
    [`https://www.youtube.com/embed/${ID}`],
  ])('reads the id from %s', (url) => {
    expect(youtubeVideoId(url)).toBe(ID);
  });

  it.each([
    ['https://www.youtube.com/@channel'],
    ['https://www.youtube.com/watch?v=short'],
    [`https://notyoutube.com/watch?v=${ID}`],
    ['not a url'],
  ])('returns null for %s', (url) => {
    expect(youtubeVideoId(url)).toBeNull();
  });
});

describe('appDeepLink', () => {
  it('builds app links only where a stable scheme exists', () => {
    expect(appDeepLink(`https://youtu.be/${ID}`, 'youtube')).toBe(`vnd.youtube:${ID}`);
    expect(appDeepLink('https://www.youtube.com/@channel', 'youtube')).toBeNull();
    expect(appDeepLink('https://www.facebook.com/watch?v=1', 'facebook'))
      .toBe('fb://facewebmodal/f?href=https%3A%2F%2Fwww.facebook.com%2Fwatch%3Fv%3D1');
    expect(appDeepLink('https://www.tiktok.com/@a/video/1', 'tiktok')).toBeNull();
    expect(appDeepLink('https://a.com', 'web')).toBeNull();
  });
});

describe('openContent', () => {
  function setup(opts: { installed?: string[]; openFails?: string[]; inAppFails?: boolean } = {}) {
    const opened: string[] = [];
    const deps: OpenContentDeps = {
      canOpenURL: async (u) => (opts.installed ?? []).some((s) => u.startsWith(s)),
      openURL: async (u) => {
        if ((opts.openFails ?? []).some((s) => u.startsWith(s))) throw new Error('no handler');
        opened.push(u);
      },
      openInAppBrowser: async (u) => {
        if (opts.inAppFails) throw new Error('no browser');
        opened.push(`inapp:${u}`);
      },
    };
    return { open: createOpenContent(deps), opened };
  }

  it('opens YouTube in its app when installed', async () => {
    const { open, opened } = setup({ installed: ['vnd.youtube:'] });
    expect(await open({ url: `https://youtu.be/${ID}`, source: 'youtube' })).toBe('app');
    expect(opened).toEqual([`vnd.youtube:${ID}`]);
  });

  it('falls back to the https URL when the app is missing', async () => {
    const { open, opened } = setup();
    expect(await open({ url: `https://youtu.be/${ID}`, source: 'youtube' })).toBe('browser');
    expect(opened).toEqual([`https://youtu.be/${ID}`]);
  });

  it('falls back to the https URL when the app link itself fails', async () => {
    const { open, opened } = setup({ installed: ['fb:'], openFails: ['fb:'] });
    expect(await open({ url: 'https://fb.watch/x', source: 'facebook' })).toBe('browser');
    expect(opened).toEqual(['https://fb.watch/x']);
  });

  it('uses the in-app browser when Android has no handler', async () => {
    const { open, opened } = setup({ openFails: ['https:'] });
    expect(await open({ url: 'https://a.com/x', source: 'web' })).toBe('browser');
    expect(opened).toEqual(['inapp:https://a.com/x']);
  });

  it('reports failed when nothing works, and never throws', async () => {
    const { open } = setup({ openFails: ['https:'], inAppFails: true });
    expect(await open({ url: 'https://a.com/x', source: 'web' })).toBe('failed');
  });

  it('refuses non-http URLs', async () => {
    const { open, opened } = setup({ installed: [''] });
    expect(await open({ url: 'javascript:alert(1)', source: 'web' })).toBe('failed');
    expect(opened).toEqual([]);
  });
});

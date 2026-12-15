import {
  createHttpMetadataFetcher, createMockMetadataFetcher, parseMetadataBody,
} from '../src/api/metadataApi';
import { MetadataFetchError } from '../src/domain/errors';

const URL_ = 'https://www.youtube.com/watch?v=abc';

function respond(status: number, body: unknown): typeof fetch {
  return (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
}

async function codeOf(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(MetadataFetchError);
    return (e as MetadataFetchError).code;
  }
  throw new Error('expected a rejection');
}

describe('createHttpMetadataFetcher', () => {
  it('POSTs { url } to {base}/metadata and returns the body', async () => {
    const calls: { input: unknown; init?: RequestInit }[] = [];
    const fetchImpl = (async (input: unknown, init?: RequestInit) => {
      calls.push({ input, init });
      return new Response(JSON.stringify({ url: URL_, title: 'T', thumbnailUrl: 'https://i/x.jpg', source: 'youtube' }));
    }) as unknown as typeof fetch;

    const r = await createHttpMetadataFetcher({ baseUrl: 'https://api.test', fetchImpl })(URL_);
    expect(r).toEqual({ url: URL_, title: 'T', thumbnailUrl: 'https://i/x.jpg', source: 'youtube' });
    expect(calls[0].input).toBe('https://api.test/metadata');
    expect(calls[0].init?.method).toBe('POST');
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ url: URL_ });
  });

  it.each([400, 422, 429, 500, 504])('turns HTTP %i into MetadataFetchError(%i)', async (status) => {
    const f = createHttpMetadataFetcher({ baseUrl: 'x', fetchImpl: respond(status, { message: 'no' }) });
    expect(await codeOf(f(URL_))).toBe(status);
  });

  it('reports network errors', async () => {
    const fetchImpl = (async () => { throw new TypeError('Network request failed'); }) as unknown as typeof fetch;
    expect(await codeOf(createHttpMetadataFetcher({ baseUrl: 'x', fetchImpl })(URL_))).toBe('network');
  });

  it('times out', async () => {
    const fetchImpl = ((_: unknown, init?: RequestInit) => new Promise((_r, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    })) as unknown as typeof fetch;
    const f = createHttpMetadataFetcher({ baseUrl: 'x', fetchImpl, timeoutMs: 10 });
    expect(await codeOf(f(URL_))).toBe('timeout');
  });

  it('rejects a 200 with a non-JSON body', async () => {
    const fetchImpl = (async () => new Response('<html>', { status: 200 })) as unknown as typeof fetch;
    expect(await codeOf(createHttpMetadataFetcher({ baseUrl: 'x', fetchImpl })(URL_))).toBe(422);
  });
});

describe('parseMetadataBody', () => {
  it('nulls blank fields and falls back to the app guess for an unknown source', () => {
    expect(parseMetadataBody({ title: '  ', thumbnailUrl: 5, source: 'vimeo' }, URL_)).toEqual({
      url: URL_, title: null, thumbnailUrl: null, source: 'youtube',
    });
  });
  it('rejects a non-object', () => {
    expect(() => parseMetadataBody(null, URL_)).toThrow(MetadataFetchError);
  });
});

describe('mock fetcher', () => {
  it('returns a [mock] title and the detected source', async () => {
    const r = await createMockMetadataFetcher(0)('https://www.tiktok.com/@a/video/1');
    expect(r.source).toBe('tiktok');
    expect(r.title).toMatch(/^\[mock\]/);
  });
  it('fails for URLs containing mock-fail', async () => {
    expect(await codeOf(createMockMetadataFetcher(0)('https://a.com/mock-fail'))).toBe(422);
  });
});

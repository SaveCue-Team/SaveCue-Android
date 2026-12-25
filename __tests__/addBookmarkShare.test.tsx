import { act } from 'react';

import { libraryStore } from '../src/data/libraryStore';
import { DataError } from '../src/data/errors';
import AddBookmarkScreen from '../src/screens/AddBookmarkScreen';
import { renderScreen } from './helpers/render';

jest.mock('../src/data/libraryStore', () => ({ libraryStore: { extractMetadata: jest.fn() } }));
jest.mock('../src/services/bookmarkContent', () => ({}));
jest.mock('expo-image', () => ({ Image: 'ExpoImage' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaProvider: 'SafeAreaProvider',
  SafeAreaView: 'SafeAreaView',
}));

const URL_A = 'https://www.youtube.com/watch?v=abc';
const extract = libraryStore.extractMetadata as jest.Mock;
type Lookup = { url: string; signal: AbortSignal; resolve: (value: unknown) => void; reject: (error: unknown) => void };
let lookups: Lookup[];

beforeEach(() => {
  lookups = [];
  extract.mockReset().mockImplementation((url: string, signal: AbortSignal) =>
    new Promise((resolve, reject) => { lookups.push({ url, signal, resolve, reject }); }));
});

const found = (title: string | null, thumbnailUrl: string | null = 'https://e.com/t.png') =>
  ({ data: { url: URL_A, title, thumbnailUrl, source: 'youtube' }, isUsingMock: false, fallbackError: null });

async function open(initialData: { url?: string; title?: string }, entry: 'share' | 'manual' = 'share') {
  const onSave = jest.fn(async (_bookmark: unknown) => undefined as void);
  const onClose = jest.fn();
  const screen = await renderScreen(
    <AddBookmarkScreen
      visible entry={entry} initialData={initialData} availableTags={[]}
      onAddTag={async (name) => name} onClose={onClose} onSave={onSave}
    />,
  );
  return { ...screen, onSave, onClose };
}
const settle = (action: () => void) => act(async () => { action(); });
const LOADING = 'Đang lấy thông tin liên kết…';

test('a share looks the link up once, shows a skeleton, then fills title and thumbnail', async () => {
  const screen = await open({ url: URL_A });
  expect(lookups.map((l) => l.url)).toEqual([URL_A]);
  expect(screen.byLabel(LOADING)).toHaveLength(1);

  await settle(() => lookups[0].resolve(found('Server title')));
  expect(screen.byLabel(LOADING)).toHaveLength(0);
  expect(screen.text()).toContain('Server title');
  expect(screen.all((n) => n.props.source?.uri === 'https://e.com/t.png')).toHaveLength(1);
  expect(lookups).toHaveLength(1);

  await screen.press('Quay lại'); // nothing was edited: no confirmation
  expect(screen.onClose).toHaveBeenCalledTimes(1);
});

test('manual entry and invalid URLs do not start a lookup', async () => {
  await open({ url: URL_A }, 'manual');
  await open({ url: 'nope' });
  await open({});
  expect(lookups).toHaveLength(0);
});

test('saving while loading works, stores no guessed title and stops the form request', async () => {
  const screen = await open({ url: URL_A });
  await screen.press('Lưu Bookmark');
  expect(screen.onSave).toHaveBeenCalledTimes(1);
  expect(screen.onSave.mock.calls[0][0]).toMatchObject({ url: URL_A, title: null, thumbnailUrl: null });
  expect(lookups[0].signal.aborted).toBe(true);
  expect(screen.onClose).toHaveBeenCalled();
});

test('a failed save resumes the lookup', async () => {
  const screen = await open({ url: URL_A });
  screen.onSave.mockRejectedValueOnce(new Error('disk full'));
  await screen.press('Lưu Bookmark');
  expect(screen.text()).toContain('disk full');
  expect(lookups).toHaveLength(2);
  await settle(() => lookups[1].resolve(found('Server title')));
  expect(screen.text()).toContain('Server title');
});

test('a failed lookup still allows saving', async () => {
  const screen = await open({ url: URL_A });
  await settle(() => lookups[0].reject(new DataError('network', 'offline')));
  expect(screen.text()).toContain('offline');
  await screen.press('Lưu Bookmark');
  expect(screen.onSave.mock.calls[0][0]).toMatchObject({ url: URL_A, title: null });
});

test('a title typed while loading is not overwritten', async () => {
  const screen = await open({ url: URL_A });
  await screen.press('Sửa thông tin');
  await screen.type('Tiêu đề gốc', 'My title');
  await settle(() => lookups[0].resolve(found('Server title')));
  await screen.press('Lưu Bookmark');
  expect(screen.onSave.mock.calls[0][0]).toMatchObject({ title: 'My title', thumbnailUrl: 'https://e.com/t.png' });
});

test('changing the URL cancels the lookup and a late result is ignored', async () => {
  const screen = await open({ url: URL_A });
  await screen.type('Dán liên kết', 'https://example.com/other-page');
  expect(lookups[0].signal.aborted).toBe(true);
  await settle(() => lookups[0].resolve(found('Wrong page')));
  expect(screen.text()).not.toContain('Wrong page');
  await screen.press('Lưu Bookmark');
  expect(screen.onSave.mock.calls[0][0]).toMatchObject({ url: 'https://example.com/other-page', title: null }); // URL placeholder is not stored (A9)
});

test('leaving the screen aborts the lookup', async () => {
  const screen = await open({ url: URL_A });
  await screen.unmount();
  expect(lookups[0].signal.aborted).toBe(true);
});

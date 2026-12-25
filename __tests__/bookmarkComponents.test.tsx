import { act, useState } from 'react';

import BookmarkCard from '../src/components/bookmark/BookmarkCard';
import FilterSheet from '../src/components/bookmark/FilterSheet';
import TagManagementScreen from '../src/screens/TagManagementScreen';
import type { Bookmark } from '../src/types/bookmark';
import { NO_FILTERS } from '../src/utils/bookmarkFilters';
import { renderScreen } from './helpers/render';

jest.mock('../src/linking/openContent', () => ({ openContent: jest.fn() }));
jest.mock('../src/services/bookmarkContent', () => ({}));
jest.mock('expo-image', () => ({ Image: 'ExpoImage' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

describe('deleting a tag', () => {
  const open = async () => {
    const onRemoveTag = jest.fn(async (_name: string) => undefined);
    const screen = await renderScreen(
      <TagManagementScreen
        tags={['a', 'unused']} bookmarks={[{ tags: ['a'] }, { tags: ['a', 'b'] }, { tags: [] }]}
        onBack={jest.fn()} onAddTag={async (n) => n} onRenameTag={async (_o, n) => n} onRemoveTag={onRemoveTag}
      />,
    );
    return { screen, onRemoveTag };
  };

  it('warns with the number of bookmarks; cancel changes nothing', async () => {
    const { screen, onRemoveTag } = await open();
    await screen.press('Xóa thẻ a');
    expect(screen.text()).toContain('Thẻ "a" đang được 2 bookmark sử dụng.');
    expect(screen.text()).toContain('1 bookmark không có thẻ nào khác sẽ được gắn thẻ "unknown".');
    await screen.press('Hủy');
    expect(onRemoveTag).not.toHaveBeenCalled();
    expect(screen.text()).not.toContain('đang được 2 bookmark');
  });

  it('confirm removes the tag once', async () => {
    const { screen, onRemoveTag } = await open();
    await screen.press('Xóa thẻ a');
    await screen.press('Xóa thẻ');
    expect(onRemoveTag.mock.calls).toEqual([['a']]);
  });
});

test('the filter sheet has no "all" option, toggles options and clears them', async () => {
  const seen: unknown[] = [];
  function Host() {
    const [filters, setFilters] = useState(NO_FILTERS);
    seen.push(filters);
    return (
      <FilterSheet visible filters={filters} availableTags={['react']} resultCount={3}
        onChange={setFilters} onClose={jest.fn()} />
    );
  }
  const screen = await renderScreen(<Host />);
  expect(screen.text()).not.toContain('Tất cả');
  await screen.press('Video');
  await screen.press('react');
  expect(seen.at(-1)).toEqual({ ...NO_FILTERS, types: ['VIDEO'], tags: ['react'] });
  await screen.press('Video');
  expect(seen.at(-1)).toEqual({ ...NO_FILTERS, tags: ['react'] });
  await screen.press('Xóa bộ lọc');
  expect(seen.at(-1)).toEqual(NO_FILTERS);
});

describe('card thumbnail', () => {
  const card = (thumbnailUrl: string | null) => {
    const bookmark: Bookmark = {
      id: '1', url: 'https://e.com', title: 'T', alias: null, thumbnailUrl, source: 'web', status: 'UNREAD',
      remindAt: null, tags: [], createdAt: 1, contentType: 'ARTICLE',
    };
    return <BookmarkCard bookmark={bookmark} onPressDetails={jest.fn()} onPressStatus={jest.fn()} onOpenSource={jest.fn()} />;
  };

  it('uses the disk cache and falls back after an error, until the URL changes', async () => {
    const screen = await renderScreen(card('https://e.com/a.png'));
    const images = () => screen.all((n) => n.type === 'ExpoImage');
    expect(images()[0].props).toMatchObject({ cachePolicy: 'memory-disk', contentFit: 'cover', transition: 200 });
    await act(async () => { images()[0].props.onError({ error: 'x' }); });
    expect(images()).toHaveLength(0);
    await screen.update(card('https://e.com/b.png'));
    expect(images()).toHaveLength(1);
  });

  it.each([null, 'not a url'])('shows only the fallback for %p', async (uri) => {
    const screen = await renderScreen(card(uri));
    expect(screen.all((n) => n.type === 'ExpoImage')).toHaveLength(0);
  });
});

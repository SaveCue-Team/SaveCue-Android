import { BookmarkNotFoundError, InvalidUrlError } from '../src/domain/errors';
import { FakeBookmarkRepository, SAMPLE_BOOKMARKS } from '../src/repository/fakeBookmarkRepository';

describe('FakeBookmarkRepository', () => {
  it('lists samples newest first and searches without diacritics', async () => {
    const repo = new FakeBookmarkRepository();
    expect((await repo.list()).map((b) => b.id)).toEqual(SAMPLE_BOOKMARKS.map((b) => b.id));
    expect((await repo.list('nau an')).map((b) => b.id)).toEqual(['sample-1', 'sample-2']);
    expect((await repo.list('da lat', 'DONE')).map((b) => b.id)).toEqual(['sample-3']);
  });

  it('adds, updates and removes like the SQLite repository', async () => {
    const repo = new FakeBookmarkRepository();
    const b = await repo.add({ url: 'https://youtu.be/x?si=1', tags: ['A', 'a'] });
    expect(b).toMatchObject({ url: 'https://youtu.be/x', source: 'youtube', tags: ['a'], status: 'UNREAD' });
    expect((await repo.list())[0].id).toBe(b.id);

    await repo.update(b.id, { alias: '  ', tags: ['Z'] });
    expect(await repo.get(b.id)).toMatchObject({ alias: null, tags: ['z'] });

    await repo.remove(b.id);
    await repo.remove(b.id);
    expect(await repo.get(b.id)).toBeNull();
  });

  it('throws the same errors', async () => {
    const repo = new FakeBookmarkRepository();
    await expect(repo.add({ url: 'nope' })).rejects.toThrow(InvalidUrlError);
    await expect(repo.updateStatus('missing', 'DONE')).rejects.toThrow(BookmarkNotFoundError);
    await expect(repo.setReminder('sample-1', NaN)).rejects.toThrow(RangeError);
  });

  it('does not leak internal state', async () => {
    const repo = new FakeBookmarkRepository();
    const b = (await repo.get('sample-1'))!;
    b.tags.push('mutated');
    expect((await repo.get('sample-1'))!.tags).toEqual(['nấu ăn']);
    expect(await repo.allTags()).toEqual(['du lịch', 'mẹo', 'nấu ăn']);
  });
});

import { router, useLocalSearchParams } from 'expo-router';

import { trackSaveFailure, trackSaveSuccess } from '@/analytics';
import { useLibrary } from '@/hooks/useLibrary';
import AddBookmarkScreen from '@/screens/AddBookmarkScreen';

/** Opened by useShareHandler as `/add?url=…&subject=…`. */
export default function AddRoute() {
    const { url, subject } = useLocalSearchParams<{ url?: string; subject?: string }>();
    const { bookmarks, tags, actions } = useLibrary();

    return (
        <AddBookmarkScreen
            visible
            initialData={{ url, title: subject }}
            entry="share"
            availableTags={tags.data}
            isDataLoading={bookmarks.status === 'loading' || tags.status === 'loading'}
            dataError={bookmarks.error?.message || tags.error?.message}
            onRetryData={() => void actions.load()}
            onAddTag={(name) => actions.createTag(name)}
            onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            onSave={async (bookmark) => {
                try {
                    trackSaveSuccess(await actions.createBookmark(bookmark), 'share');
                } catch (error) {
                    trackSaveFailure(error, 'share');
                    throw error;
                }
            }}
        />
    );
}

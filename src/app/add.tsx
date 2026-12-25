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
            key={JSON.stringify([url, subject])} // a new share must never reuse the previous draft
            visible
            initialData={{ url, title: subject }}
            entry="share"
            availableTags={tags.data}
            // Opening this screen reloads the library; only the very first load (no source yet) blocks the form.
            isDataLoading={[bookmarks, tags].some((resource) => resource.status === 'loading' && resource.source === null)}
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

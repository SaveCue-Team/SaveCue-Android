import {
    useReminderNavigation,
} from '../../src/reminder/navigationStore';

describe('Reminder Navigation Store', () => {
    beforeEach(() => {
        useReminderNavigation.setState({
            pending: null,
        });
    });

    // NS-01
    test('stores a pending navigation request', () => {
        const request = {
            bookmarkId: 'bookmark-1',
            responseKey: 'response-1',
        };

        useReminderNavigation
            .getState()
            .requestOpen(request);

        expect(
            useReminderNavigation.getState().pending,
        ).toEqual(request);
    });

    // NS-02
    test('consumes a matching navigation request', () => {
        useReminderNavigation
            .getState()
            .requestOpen({
                bookmarkId: 'bookmark-1',
                responseKey: 'response-1',
            });

        useReminderNavigation
            .getState()
            .consume('response-1');

        expect(
            useReminderNavigation.getState().pending,
        ).toBeNull();
    });

    // NS-03
    test('does not consume a different response', () => {
        const request = {
            bookmarkId: 'bookmark-1',
            responseKey: 'response-1',
        };

        useReminderNavigation
            .getState()
            .requestOpen(request);

        useReminderNavigation
            .getState()
            .consume('different-response');

        expect(
            useReminderNavigation.getState().pending,
        ).toEqual(request);
    });

    // NS-04
    test('preserves the latest navigation request', () => {
        const store =
            useReminderNavigation.getState();

        store.requestOpen({
            bookmarkId: 'bookmark-1',
            responseKey: 'response-1',
        });

        store.requestOpen({
            bookmarkId: 'bookmark-2',
            responseKey: 'response-2',
        });

        store.consume('response-1');

        expect(
            useReminderNavigation.getState().pending,
        ).toEqual({
            bookmarkId: 'bookmark-2',
            responseKey: 'response-2',
        });
    });
});
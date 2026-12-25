jest.mock('expo-notifications', () => ({
    AndroidImportance: {
        HIGH: 4,
    },
    AndroidNotificationVisibility: {
        PUBLIC: 1,
    },

    SchedulableTriggerInputTypes: {
        DATE: 'date',
    },

    DEFAULT_ACTION_IDENTIFIER:
        'expo.modules.notifications.actions.DEFAULT',

    setNotificationChannelAsync:
        jest.fn(async () => undefined),

    getPermissionsAsync:
        jest.fn(async () => ({
            granted: true,
            canAskAgain: true,
        })),

    requestPermissionsAsync:
        jest.fn(async () => ({
            granted: true,
            canAskAgain: true,
        })),

    setNotificationHandler:
        jest.fn(),

    scheduleNotificationAsync:
        jest.fn(async () => 'mock-notification-id'),

    cancelScheduledNotificationAsync:
        jest.fn(async () => undefined),

    dismissNotificationAsync:
        jest.fn(async () => undefined),

    getAllScheduledNotificationsAsync:
        jest.fn(async () => []),

    addNotificationResponseReceivedListener:
        jest.fn(() => ({
            remove: jest.fn(),
        })),

    getLastNotificationResponse:
        jest.fn(() => null),

    clearLastNotificationResponse:
        jest.fn(),
}));

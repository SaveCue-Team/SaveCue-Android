import {
  getAnalytics,
  logEvent,
} from '@react-native-firebase/analytics';

import {
  trackEvent,
} from '../../src/analytics/analyticsService';

jest.mock('@react-native-firebase/analytics', () => ({
  getAnalytics: jest.fn(),
  logEvent: jest.fn(),
}));

const mockGetAnalytics = jest.mocked(getAnalytics);
const mockLogEvent = jest.mocked(logEvent);

describe('Analytics Service', () => {
  beforeEach(() => {
    jest.resetAllMocks();

    mockLogEvent.mockResolvedValue(undefined);
  });

  it('tracks a valid analytics event', async () => {
    await trackEvent('share_received', {
      source: 'youtube',
    });

    expect(mockGetAnalytics).toHaveBeenCalledTimes(1);

    expect(mockLogEvent).toHaveBeenCalledWith(
      mockGetAnalytics.mock.results[0].value,
      'share_received',
      {
        source: 'youtube',
      },
    );
  });

  it('converts true boolean to 1', async () => {
    await trackEvent('notification_permission', {
      granted: true,
    });

    expect(mockLogEvent).toHaveBeenCalledWith(
      expect.anythingOrUndefined,
      'notification_permission',
      { granted: 1 },
    );
  });

  it('converts false boolean to 0', async () => {
    await trackEvent('notification_permission', {
      granted: false,
    });

    expect(mockLogEvent.mock.calls[0][2]).toEqual({
      granted: 0,
    });
  });

  it('preserves numeric and string parameters', async () => {
    await trackEvent('save_success', {
      source: 'youtube',
      entry: 'manual',
      has_alias: true,
      tag_count: 3,
    });

    expect(mockLogEvent.mock.calls[0][2]).toEqual({
      source: 'youtube',
      entry: 'manual',
      has_alias: 1,
      tag_count: 3,
    });
  });

  it('supports events without parameters', async () => {
    await trackEvent('reminder_set', {});

    expect(mockLogEvent.mock.calls[0][2]).toEqual({});
  });

  it('does not propagate Firebase errors', async () => {
    mockLogEvent.mockRejectedValueOnce(
      new Error('Firebase unavailable'),
    );

    await expect(
      trackEvent('reminder_opened', {}),
    ).resolves.toBeUndefined();
  });
});
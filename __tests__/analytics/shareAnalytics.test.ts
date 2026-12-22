import {
    trackShareResult,
} from '../../src/analytics/shareAnalytics';

import {
    trackEvent,
} from '../../src/analytics/analyticsService';

jest.mock('../../src/analytics/analyticsService', () => ({
  trackEvent: jest.fn(),
}));

const mockTrackEvent = jest.mocked(trackEvent);

describe('Share Analytics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('tracks a valid YouTube share', () => {
    trackShareResult({
      ok: true,
      url: 'https://www.youtube.com/watch?v=123',
    });

    expect(mockTrackEvent).toHaveBeenCalledWith(
      'share_received',
      { source: 'youtube' },
    );
  });

  it('tracks a valid TikTok share', () => {
    trackShareResult({
      ok: true,
      url: 'https://www.tiktok.com/video/123',
    });

    expect(mockTrackEvent).toHaveBeenCalledWith(
      'share_received',
      { source: 'tiktok' },
    );
  });

  it('tracks shared content without a URL', () => {
    trackShareResult({
      ok: false,
      reason: 'no_url',
    });

    expect(mockTrackEvent).toHaveBeenCalledWith(
      'save_failed',
      {
        entry: 'share',
        reason: 'no_url',
      },
    );
  });

  it('tracks a share processing error', () => {
    trackShareResult({
      ok: false,
      reason: 'error',
    });

    expect(mockTrackEvent).toHaveBeenCalledWith(
      'save_failed',
      {
        entry: 'share',
        reason: 'error',
      },
    );
  });

  it('does not send the URL or subject', () => {
    trackShareResult({
      ok: true,
      url: 'https://example.com/private-content',
      subject: 'Private subject',
    });

    expect(mockTrackEvent).toHaveBeenCalledTimes(1);

    expect(mockTrackEvent).toHaveBeenCalledWith(
      'share_received',
      { source: 'web' },
    );
  });
});
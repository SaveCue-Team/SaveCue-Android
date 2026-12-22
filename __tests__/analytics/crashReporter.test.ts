import {
    recordError,
} from '@react-native-firebase/crashlytics';

import {
    reportError,
} from '../../src/analytics/crashReporter';

jest.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: jest.fn(),
  recordError: jest.fn(),
}));

const mockRecordError = jest.mocked(recordError);

describe('Crash Reporter', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('records a sanitized metadata error', async () => {
    await reportError(
      'metadata',
      'operation_failed',
    );

    expect(mockRecordError).toHaveBeenCalledTimes(1);

    const error = mockRecordError.mock.calls[0][1];

    expect(error.name).toBe(
      'SaveCueMonitoringError',
    );

    expect(error.message).toBe(
      'metadata:operation_failed',
    );
  });

  it('uses unknown as the default error code', async () => {
    await reportError('database');

    const error = mockRecordError.mock.calls[0][1];

    expect(error.message).toBe(
      'database:unknown',
    );
  });

  it('does not propagate Crashlytics errors', async () => {
    mockRecordError.mockImplementationOnce(() => {
      throw new Error('Crashlytics unavailable');
    });

    await expect(
      reportError('metadata', 'timeout'),
    ).resolves.toBeUndefined();
  });
});
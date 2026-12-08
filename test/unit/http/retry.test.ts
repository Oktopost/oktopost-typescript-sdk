import { retryWithBackoff, type RetryConfig } from '../../../src/http/retry.js';
import { resolveTransportConfig } from '../../../src/http/config.js';
import {
  OktopostAbortError,
  OktopostApiError,
  OktopostAuthError,
  OktopostPermissionError,
  OktopostNotFoundError,
  OktopostRateLimitError,
  OktopostError,
  OktopostTimeoutError,
  OktopostResponseBodyError,
  OktopostHookError,
  OktopostConnectionError,
} from '../../../src/http/errors.js';

const clientDefaults = resolveTransportConfig({
  baseUrl: 'https://api.oktopost.com/v2',
  accountId: 'testAccount',
  apiKey: 'testKey',
  timeout: 30_000,
  maxRetries: 0,
});

function policy(options: Partial<RetryConfig> & Pick<RetryConfig, 'maxRetries'>): RetryConfig {
  return {
    baseDelayMs: clientDefaults.retryBaseDelayMs,
    maxRateLimitWaitMs: clientDefaults.maxRateLimitWaitMs,
    idempotent: false,
    retryWritesOnServerError: clientDefaults.retryWritesOnServerError,
    ...options,
  };
}

describe('retryWithBackoff', () => {
  it('returns on first successful attempt', async () => {
    const fn = vi.fn().mockResolvedValue('success');
    const result = await retryWithBackoff(fn, policy({ maxRetries: 3, baseDelayMs: 1 }));
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('resends an idempotent request after 5xx errors up to maxRetries', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new OktopostApiError('Server error', 500))
      .mockRejectedValueOnce(new OktopostApiError('Server error', 502))
      .mockResolvedValue('recovered');

    const result = await retryWithBackoff(
      fn,
      policy({ maxRetries: 3, baseDelayMs: 1, idempotent: true }),
    );
    expect(result).toBe('recovered');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('throws after maxRetries exhausted', async () => {
    const fn = vi.fn().mockRejectedValue(new OktopostApiError('Server error', 500));
    await expect(
      retryWithBackoff(fn, policy({ maxRetries: 2, baseDelayMs: 1, idempotent: true })),
    ).rejects.toThrow('Server error');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  describe('a 5xx answer to a request that is not idempotent', () => {
    it('is not resent by default, since the server may have saved the write', async () => {
      const error = new OktopostApiError('An unexpected error has occurred', 500);
      const fn = vi.fn().mockRejectedValue(error);
      await expect(retryWithBackoff(fn, policy({ maxRetries: 3, baseDelayMs: 1 }))).rejects.toBe(
        error,
      );
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('is resent when the caller allows resending writes after a 5xx', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new OktopostApiError('An unexpected error has occurred', 500))
        .mockResolvedValue('ok');
      await expect(
        retryWithBackoff(
          fn,
          policy({ maxRetries: 1, baseDelayMs: 1, retryWritesOnServerError: true }),
        ),
      ).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  it('does not retry OktopostAuthError, even for a GET', async () => {
    const fn = vi.fn().mockRejectedValue(new OktopostAuthError());
    await expect(retryWithBackoff(fn, policy({ maxRetries: 3, idempotent: true }))).rejects.toThrow(
      OktopostAuthError,
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does not retry OktopostPermissionError, even for a GET', async () => {
    const fn = vi.fn().mockRejectedValue(new OktopostPermissionError());
    await expect(retryWithBackoff(fn, policy({ maxRetries: 3, idempotent: true }))).rejects.toThrow(
      OktopostPermissionError,
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does not retry OktopostNotFoundError, even for a GET', async () => {
    const fn = vi.fn().mockRejectedValue(new OktopostNotFoundError());
    await expect(retryWithBackoff(fn, policy({ maxRetries: 3, idempotent: true }))).rejects.toThrow(
      OktopostNotFoundError,
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does not retry 400 errors', async () => {
    const fn = vi.fn().mockRejectedValue(new OktopostApiError('Bad request', 400));
    await expect(retryWithBackoff(fn, policy({ maxRetries: 3 }))).rejects.toThrow('Bad request');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an unparseable 200', new OktopostError('Failed to parse JSON response', 200)],
    ['Result false with 200', new OktopostApiError('Unknown API error', 200)],
    ['a 3xx', new OktopostError('Failed to parse JSON response', 302)],
  ])('does not resend after %s, since the server answered', async (_case, error) => {
    const fn = vi.fn().mockRejectedValue(error);
    await expect(retryWithBackoff(fn, policy({ maxRetries: 3, baseDelayMs: 1 }))).rejects.toBe(
      error,
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  describe('a body read that timed out after the headers', () => {
    const timedOutBody = () => new OktopostTimeoutError('Request timed out', 200);

    it('is not resent when the request is not idempotent', async () => {
      const fn = vi.fn().mockRejectedValue(timedOutBody());
      await expect(retryWithBackoff(fn, policy({ maxRetries: 3, baseDelayMs: 1 }))).rejects.toThrow(
        OktopostTimeoutError,
      );
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('is not resent after a 5xx when not idempotent, like any 5xx', async () => {
      const error = new OktopostTimeoutError('Request timed out', 503);
      const fn = vi.fn().mockRejectedValue(error);
      await expect(retryWithBackoff(fn, policy({ maxRetries: 3, baseDelayMs: 1 }))).rejects.toBe(
        error,
      );
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('is resent when the request is idempotent', async () => {
      const fn = vi.fn().mockRejectedValueOnce(timedOutBody()).mockResolvedValue('ok');
      await expect(
        retryWithBackoff(fn, policy({ maxRetries: 3, baseDelayMs: 1, idempotent: true })),
      ).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it.each([
      ['timed out', () => new OktopostTimeoutError('Request timed out', 400)],
      ['failed to read', () => new OktopostResponseBodyError('Failed to read', 409)],
    ])(
      'is not resent after a 4xx whose body %s, even when idempotent',
      async (_case, makeError) => {
        const error = makeError();
        const fn = vi.fn().mockRejectedValue(error);
        await expect(
          retryWithBackoff(fn, policy({ maxRetries: 3, baseDelayMs: 1, idempotent: true })),
        ).rejects.toBe(error);
        expect(fn).toHaveBeenCalledTimes(1);
      },
    );
  });

  describe('rate limits', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('waits for a Retry-After equal to the default cap of 60 s', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new OktopostRateLimitError('Too Many Requests', { retryAfter: 60 }))
        .mockResolvedValue('ok');

      const promise = retryWithBackoff(fn, policy({ maxRetries: 1 }));
      await vi.advanceTimersByTimeAsync(60_000);

      await expect(promise).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('waits for Retry-After before retrying', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new OktopostRateLimitError('Too Many Requests', { retryAfter: 5 }))
        .mockResolvedValue('ok');

      const promise = retryWithBackoff(fn, policy({ maxRetries: 1, baseDelayMs: 1 }));
      await vi.advanceTimersByTimeAsync(4_999);
      expect(fn).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);

      await expect(promise).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('throws at once when Retry-After is longer than the wait cap', async () => {
      const error = new OktopostRateLimitError('Too Many Requests', { retryAfter: 61 });
      const fn = vi.fn().mockRejectedValue(error);

      await expect(retryWithBackoff(fn, policy({ maxRetries: 3 }))).rejects.toBe(error);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('waits longer when the caller raises the wait cap', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new OktopostRateLimitError('Too Many Requests', { retryAfter: 900 }))
        .mockResolvedValue('ok');

      const promise = retryWithBackoff(
        fn,
        policy({ maxRetries: 1, maxRateLimitWaitMs: 15 * 60 * 1_000 }),
      );
      await vi.advanceTimersByTimeAsync(900_000);

      await expect(promise).resolves.toBe('ok');
    });

    it('throws when Retry-After exceeds the Node.js timer range', async () => {
      const error = new OktopostRateLimitError('Too Many Requests', { retryAfter: 2_147_484 });
      const fn = vi.fn().mockRejectedValue(error);

      const result = retryWithBackoff(
        fn,
        policy({
          maxRetries: 1,
          maxRateLimitWaitMs: 2_147_484_000,
        }),
      ).catch((failure: unknown) => failure);

      await vi.advanceTimersByTimeAsync(0);
      expect(vi.getTimerCount()).toBe(0);
      expect(await result).toBe(error);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it.each(['plan', 'burst'] as const)(
      'throws a %s limit without Retry-After at once',
      async (limit) => {
        const error = new OktopostRateLimitError('Too Many Requests', { limit });
        const fn = vi.fn().mockRejectedValue(error);

        await expect(retryWithBackoff(fn, policy({ maxRetries: 3 }))).rejects.toBe(error);
        expect(fn).toHaveBeenCalledTimes(1);
      },
    );

    it('throws at once with maxRetries 0, even when Retry-After fits the cap', async () => {
      const error = new OktopostRateLimitError('Too Many Requests', { retryAfter: 1 });
      const fn = vi.fn().mockRejectedValue(error);

      await expect(retryWithBackoff(fn, policy({ maxRetries: 0 }))).rejects.toBe(error);
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('a request that got no answer', () => {
    const networkError = (code: string) =>
      new OktopostConnectionError('Request to POST /post got no response', {
        cause: new TypeError('fetch failed', { cause: Object.assign(new Error(code), { code }) }),
      });

    const noAnswer = [
      ['a timeout before the headers', () => new OktopostTimeoutError('Request timed out')],
      ['a dropped connection', () => networkError('UND_ERR_SOCKET')],
      [
        'an error without a code',
        () =>
          new OktopostConnectionError('Request to POST /post got no response', {
            cause: new Error('network failure'),
          }),
      ],
    ] as const;

    it.each(noAnswer)('is resent after %s when idempotent', async (_case, makeError) => {
      const fn = vi.fn().mockRejectedValueOnce(makeError()).mockResolvedValue('ok');
      await expect(
        retryWithBackoff(fn, policy({ maxRetries: 1, baseDelayMs: 1, idempotent: true })),
      ).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it.each(noAnswer)('is not resent after %s when not idempotent', async (_case, makeError) => {
      const error = makeError();
      const fn = vi.fn().mockRejectedValue(error);
      await expect(retryWithBackoff(fn, policy({ maxRetries: 3, baseDelayMs: 1 }))).rejects.toBe(
        error,
      );
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it.each(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT'])(
      'is resent for any method when the connection was never opened (%s)',
      async (code) => {
        const fn = vi.fn().mockRejectedValueOnce(networkError(code)).mockResolvedValue('ok');
        await expect(retryWithBackoff(fn, policy({ maxRetries: 1, baseDelayMs: 1 }))).resolves.toBe(
          'ok',
        );
        expect(fn).toHaveBeenCalledTimes(2);
      },
    );

    it('reads the code from what fetch threw when it carries the code itself', async () => {
      const error = new OktopostConnectionError('Request to POST /post got no response', {
        cause: Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }),
      });
      const fn = vi.fn().mockRejectedValueOnce(error).mockResolvedValue('ok');
      await expect(retryWithBackoff(fn, policy({ maxRetries: 1, baseDelayMs: 1 }))).resolves.toBe(
        'ok',
      );
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  it.each([
    ['onRequest', undefined],
    ['onResponse', 503],
  ] as const)('never resends after the %s hook failed', async (hook, statusCode) => {
    const error = new OktopostHookError(hook, 'The hook failed', statusCode);
    const fn = vi.fn().mockRejectedValue(error);
    await expect(
      retryWithBackoff(fn, policy({ maxRetries: 3, baseDelayMs: 1, idempotent: true })),
    ).rejects.toBe(error);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it.each([undefined, 200])(
    'never resends a call its signal aborted, with status %s',
    async (statusCode) => {
      const error = new OktopostAbortError('Request to GET /me was aborted', statusCode);
      const fn = vi.fn().mockRejectedValue(error);
      await expect(
        retryWithBackoff(fn, policy({ maxRetries: 3, baseDelayMs: 1, idempotent: true })),
      ).rejects.toBe(error);
      expect(fn).toHaveBeenCalledTimes(1);
    },
  );

  it('uses default baseDelayMs when not specified', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new OktopostApiError('err', 500))
      .mockResolvedValue('ok');

    vi.useFakeTimers();
    const promise = retryWithBackoff(fn, policy({ maxRetries: 1, idempotent: true }));
    await vi.advanceTimersByTimeAsync(2_500);
    const result = await promise;
    vi.useRealTimers();

    expect(result).toBe('ok');
  });
});

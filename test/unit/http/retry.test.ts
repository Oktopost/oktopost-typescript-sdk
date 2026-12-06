import { retryWithBackoff } from '../../../src/http/retry.js';
import {
  OktopostApiError,
  OktopostAuthError,
  OktopostPermissionError,
  OktopostNotFoundError,
  OktopostRateLimitError,
  OktopostError,
  OktopostTimeoutError,
} from '../../../src/http/errors.js';

describe('retryWithBackoff', () => {
  it('returns on first successful attempt', async () => {
    const fn = vi.fn().mockResolvedValue('success');
    const result = await retryWithBackoff(fn, { maxRetries: 3, baseDelayMs: 1 });
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries on 5xx errors up to maxRetries', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new OktopostApiError('Server error', 500))
      .mockRejectedValueOnce(new OktopostApiError('Server error', 502))
      .mockResolvedValue('recovered');

    const result = await retryWithBackoff(fn, { maxRetries: 3, baseDelayMs: 1 });
    expect(result).toBe('recovered');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('throws after maxRetries exhausted', async () => {
    const fn = vi.fn().mockRejectedValue(new OktopostApiError('Server error', 500));
    await expect(retryWithBackoff(fn, { maxRetries: 2, baseDelayMs: 1 })).rejects.toThrow(
      'Server error',
    );
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('does not retry OktopostAuthError', async () => {
    const fn = vi.fn().mockRejectedValue(new OktopostAuthError());
    await expect(retryWithBackoff(fn, { maxRetries: 3 })).rejects.toThrow(OktopostAuthError);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does not retry OktopostPermissionError', async () => {
    const fn = vi.fn().mockRejectedValue(new OktopostPermissionError());
    await expect(retryWithBackoff(fn, { maxRetries: 3 })).rejects.toThrow(
      OktopostPermissionError,
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does not retry OktopostNotFoundError', async () => {
    const fn = vi.fn().mockRejectedValue(new OktopostNotFoundError());
    await expect(retryWithBackoff(fn, { maxRetries: 3 })).rejects.toThrow(OktopostNotFoundError);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does not retry 400 errors', async () => {
    const fn = vi.fn().mockRejectedValue(new OktopostApiError('Bad request', 400));
    await expect(retryWithBackoff(fn, { maxRetries: 3 })).rejects.toThrow('Bad request');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an unparseable 200', new OktopostError('Failed to parse JSON response', 200)],
    ['Result false with 200', new OktopostApiError('Unknown API error', 200)],
    ['a 3xx', new OktopostError('Failed to parse JSON response', 302)],
  ])('does not resend after %s, since the server answered', async (_case, error) => {
    const fn = vi.fn().mockRejectedValue(error);
    await expect(retryWithBackoff(fn, { maxRetries: 3, baseDelayMs: 1 })).rejects.toBe(error);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  describe('a body read that timed out after the headers', () => {
    const timedOutBody = () => new OktopostTimeoutError('Request timed out', 200);

    it('is not resent when the request is not idempotent', async () => {
      const fn = vi.fn().mockRejectedValue(timedOutBody());
      await expect(retryWithBackoff(fn, { maxRetries: 3, baseDelayMs: 1 })).rejects.toThrow(
        OktopostTimeoutError,
      );
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('is resent for any method after a 5xx, like any 5xx', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new OktopostTimeoutError('Request timed out', 503))
        .mockResolvedValue('ok');
      await expect(retryWithBackoff(fn, { maxRetries: 3, baseDelayMs: 1 })).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('is resent when the request is idempotent', async () => {
      const fn = vi.fn().mockRejectedValueOnce(timedOutBody()).mockResolvedValue('ok');
      await expect(
        retryWithBackoff(fn, { maxRetries: 3, baseDelayMs: 1, idempotent: true }),
      ).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });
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

      const promise = retryWithBackoff(fn, { maxRetries: 1 });
      await vi.advanceTimersByTimeAsync(60_000);

      await expect(promise).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('waits for Retry-After before retrying', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new OktopostRateLimitError('Too Many Requests', { retryAfter: 5 }))
        .mockResolvedValue('ok');

      const promise = retryWithBackoff(fn, { maxRetries: 1, baseDelayMs: 1 });
      await vi.advanceTimersByTimeAsync(4_999);
      expect(fn).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);

      await expect(promise).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('throws at once when Retry-After is longer than the wait cap', async () => {
      const error = new OktopostRateLimitError('Too Many Requests', { retryAfter: 61 });
      const fn = vi.fn().mockRejectedValue(error);

      await expect(retryWithBackoff(fn, { maxRetries: 3 })).rejects.toBe(error);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('waits longer when the caller raises the wait cap', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new OktopostRateLimitError('Too Many Requests', { retryAfter: 900 }))
        .mockResolvedValue('ok');

      const promise = retryWithBackoff(fn, { maxRetries: 1, maxRateLimitWaitMs: 15 * 60 * 1_000 });
      await vi.advanceTimersByTimeAsync(900_000);

      await expect(promise).resolves.toBe('ok');
    });

    it('throws when Retry-After exceeds the Node.js timer range', async () => {
      const error = new OktopostRateLimitError('Too Many Requests', { retryAfter: 2_147_484 });
      const fn = vi.fn().mockRejectedValue(error);

      const result = retryWithBackoff(fn, {
        maxRetries: 1,
        maxRateLimitWaitMs: 2_147_484_000,
      }).catch((failure: unknown) => failure);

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

        await expect(retryWithBackoff(fn, { maxRetries: 3 })).rejects.toBe(error);
        expect(fn).toHaveBeenCalledTimes(1);
      },
    );

    it('throws at once with maxRetries 0, even when Retry-After fits the cap', async () => {
      const error = new OktopostRateLimitError('Too Many Requests', { retryAfter: 1 });
      const fn = vi.fn().mockRejectedValue(error);

      await expect(retryWithBackoff(fn, { maxRetries: 0 })).rejects.toBe(error);
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  it('retries generic errors', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error('network failure'))
      .mockResolvedValue('ok');

    const result = await retryWithBackoff(fn, { maxRetries: 1, baseDelayMs: 1 });
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('uses default baseDelayMs when not specified', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new OktopostApiError('err', 500))
      .mockResolvedValue('ok');

    vi.useFakeTimers();
    const promise = retryWithBackoff(fn, { maxRetries: 1 });
    await vi.advanceTimersByTimeAsync(2_500);
    const result = await promise;
    vi.useRealTimers();

    expect(result).toBe('ok');
  });
});

import { Oktopost, type OktopostConfig } from '../../src/client.js';
import { OktopostConfigError } from '../../src/http/errors.js';
import { AccountNamespace } from '../../src/resources/account/index.js';
import { PublishingNamespace } from '../../src/resources/publishing/index.js';
import { AnalyticsNamespace } from '../../src/resources/analytics/index.js';

function thrownBy(make: () => unknown): unknown {
  try {
    make();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('Oktopost', () => {
  it('throws if accountId is missing', () => {
    const error = thrownBy(() => new Oktopost({ accountId: '', apiKey: 'key' }));
    expect(error).toBeInstanceOf(OktopostConfigError);
    expect(error).toMatchObject({ message: 'accountId is required' });
  });

  it('throws if apiKey is missing', () => {
    const error = thrownBy(() => new Oktopost({ accountId: 'id', apiKey: '' }));
    expect(error).toBeInstanceOf(OktopostConfigError);
    expect(error).toMatchObject({ message: 'apiKey is required' });
  });

  it('throws OktopostConfigError when called without a config', () => {
    // @ts-expect-error: JavaScript callers can leave the config out.
    const error = thrownBy(() => new Oktopost());
    expect(error).toBeInstanceOf(OktopostConfigError);
  });

  describe('options', () => {
    const construct = (options: Record<string, unknown>) => () =>
      new Oktopost({ accountId: 'id', apiKey: 'key', ...options } as OktopostConfig);

    const timeoutRange = 'timeout must be a number of milliseconds from 1 to 2147483647';
    const retriesRange = 'maxRetries must be a whole number, 0 or more';
    const waitRange =
      'maxRateLimitWaitMs must be a number of milliseconds, 0 or more (0 turns waiting off)';
    const circular: Record<string, unknown> = {};
    circular.self = circular;

    it.each([
      [{ timeout: 0 }, `${timeoutRange}, got 0`],
      [{ timeout: Infinity }, `${timeoutRange}, got Infinity`],
      [{ timeout: NaN }, `${timeoutRange}, got NaN`],
      [{ timeout: 2 ** 31 }, `${timeoutRange}, got 2147483648`],
      [{ timeout: '30000' }, `${timeoutRange}, got "30000"`],
      [{ maxRetries: -1 }, `${retriesRange}, got -1`],
      [{ maxRetries: 1.5 }, `${retriesRange}, got 1.5`],
      [{ maxRetries: NaN }, `${retriesRange}, got NaN`],
      [{ maxRetries: Infinity }, `${retriesRange}, got Infinity`],
      [{ maxRateLimitWaitMs: -1 }, `${waitRange}, got -1`],
      [{ maxRateLimitWaitMs: NaN }, `${waitRange}, got NaN`],
      [
        { retryWritesOnServerError: 'yes' },
        'retryWritesOnServerError must be a boolean, got "yes"',
      ],
      [{ fetch: {} }, 'fetch must be a function, got an object'],
      [{ onResponse: 'log' }, 'onResponse must be a function, got "log"'],
      [{ region: 'EU' }, `region must be 'us' or 'eu', got "EU"`],
      [{ region: 10n }, `region must be 'us' or 'eu', got 10`],
      [{ region: circular }, `region must be 'us' or 'eu', got an object`],
    ])('rejects %o', (options, message) => {
      const error = thrownBy(construct(options));
      expect(error).toBeInstanceOf(OktopostConfigError);
      expect(error).toMatchObject({ message });
    });

    it.each([
      'api.oktopost.com/v2',
      'ftp://api.oktopost.com/v2',
      'https://user:secret@api.oktopost.com/v2',
      'https://user@api.oktopost.com/v2',
      'https://api.oktopost.com/v2?debug=1',
      'https://api.oktopost.com/v2#top',
    ])('rejects the baseUrl %s without repeating it', (baseUrl) => {
      const error = thrownBy(construct({ baseUrl }));
      expect(error).toBeInstanceOf(OktopostConfigError);
      expect((error as Error).message).not.toContain(baseUrl);
    });

    it.each([
      { timeout: 2_147_483_647, maxRetries: 0, maxRateLimitWaitMs: 0 },
      { timeout: 1, maxRateLimitWaitMs: 2_147_483_647 },
      { timeout: Number('16.1') * 1000 },
      { maxRateLimitWaitMs: 0.5 },
      { maxRateLimitWaitMs: Infinity },
      { retryWritesOnServerError: false, baseUrl: 'http://localhost:8080/v2' },
    ])('accepts %o', (options) => {
      expect(construct(options)).not.toThrow();
    });

    it('ignores region when baseUrl is given', async () => {
      const fetch = vi
        .fn()
        .mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));

      await construct({ region: 'US', baseUrl: 'https://proxy.example.com/v2', fetch })().me();

      expect(String(fetch.mock.calls[0][0])).toBe('https://proxy.example.com/v2/me');
    });

    it('treats null options as not set', async () => {
      const fetch = vi
        .fn<typeof globalThis.fetch>()
        .mockResolvedValueOnce(
          new Response('Too Many Requests', { status: 429, headers: { 'Retry-After': '2' } }),
        )
        .mockResolvedValueOnce(Response.json({ Result: true, User: {}, Account: {} }));
      vi.stubGlobal('fetch', fetch);
      vi.useFakeTimers();
      try {
        const client = construct({
          region: null,
          baseUrl: null,
          timeout: null,
          maxRetries: null,
          maxRateLimitWaitMs: null,
          retryWritesOnServerError: null,
          fetch: null,
          onRequest: null,
          onResponse: null,
        })();
        const call = client.me();
        await vi.advanceTimersByTimeAsync(2_000);
        await call;
      } finally {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      }

      expect(fetch).toHaveBeenCalledTimes(2);
      expect(String(fetch.mock.calls[1][0])).toBe('https://api.oktopost.com/v2/me');
    });
  });

  it('uses US base URL by default', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));

    const client = new Oktopost({ accountId: 'id', apiKey: 'key', fetch });
    await client.me();

    const [url] = fetch.mock.calls[0];
    expect(url).toContain('https://api.oktopost.com/v2/me');
  });

  it('uses EU base URL when region is eu', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));

    const client = new Oktopost({ accountId: 'id', apiKey: 'key', region: 'eu', fetch });
    await client.me();

    const [url] = fetch.mock.calls[0];
    expect(url).toContain('https://eu-api.oktopost.com/v2/me');
  });

  it('uses custom baseUrl when provided', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));

    const client = new Oktopost({
      accountId: 'id',
      apiKey: 'key',
      baseUrl: 'https://custom.api.com/v2',
      fetch,
    });
    await client.me();

    const [url] = fetch.mock.calls[0];
    expect(url).toContain('https://custom.api.com/v2/me');
  });

  it('me() calls GET /me', async () => {
    const fetch = vi.fn().mockResolvedValue(
      Response.json({
        Result: true,
        User: { Id: '001', Name: 'John', Email: 'john@test.com', LastLogin: '2024-01-01' },
        Account: { Id: '002', Name: 'Acme' },
      }),
    );

    const client = new Oktopost({ accountId: 'id', apiKey: 'key', fetch });
    const result = await client.me();

    expect(result.User.Name).toBe('John');
    expect(result.Account.Name).toBe('Acme');
  });

  it('getHttpClient returns the internal http client', () => {
    const client = new Oktopost({
      accountId: 'id',
      apiKey: 'key',
      fetch: vi.fn(),
    });
    expect(client.getHttpClient()).toBeDefined();
  });

  it('passes onRequest and onResponse hooks', async () => {
    const onRequest = vi.fn();
    const onResponse = vi.fn();
    const fetch = vi.fn().mockResolvedValue(Response.json({ Result: true }));

    const client = new Oktopost({
      accountId: 'id',
      apiKey: 'key',
      fetch,
      onRequest,
      onResponse,
    });

    await client.me();

    expect(onRequest).toHaveBeenCalledTimes(1);
    expect(onResponse).toHaveBeenCalledTimes(1);
  });

  it('passes maxRateLimitWaitMs to the retry loop', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('Too Many Requests', { status: 429, headers: { 'Retry-After': '90' } }),
      )
      .mockResolvedValueOnce(Response.json({ Result: true, User: {}, Account: {} }));
    const client = new Oktopost({
      accountId: 'id',
      apiKey: 'key',
      fetch,
      maxRetries: 1,
      maxRateLimitWaitMs: 90_000,
    });

    vi.useFakeTimers();
    try {
      const promise = client.me();
      await vi.advanceTimersByTimeAsync(90_000);
      await promise;
    } finally {
      vi.useRealTimers();
    }
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('uses default timeout and maxRetries', () => {
    const client = new Oktopost({
      accountId: 'id',
      apiKey: 'key',
      fetch: vi.fn(),
    });
    expect(client).toBeDefined();
  });

  it('exposes account namespace', () => {
    const client = new Oktopost({ accountId: 'id', apiKey: 'key', fetch: vi.fn() });
    expect(client.account).toBeInstanceOf(AccountNamespace);
  });

  it('exposes publishing namespace', () => {
    const client = new Oktopost({ accountId: 'id', apiKey: 'key', fetch: vi.fn() });
    expect(client.publishing).toBeInstanceOf(PublishingNamespace);
  });

  it('exposes analytics namespace', () => {
    const client = new Oktopost({ accountId: 'id', apiKey: 'key', fetch: vi.fn() });
    expect(client.analytics).toBeInstanceOf(AnalyticsNamespace);
  });
});

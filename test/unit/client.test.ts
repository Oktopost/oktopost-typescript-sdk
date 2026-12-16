import { Oktopost, type OktopostConfig } from '../../src/client.js';
import {
  OktopostConfigError,
  OktopostRateLimitError,
  OktopostTimeoutError,
} from '../../src/http/errors.js';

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
      new Oktopost({
        accountId: 'id',
        apiKey: 'key',
        shareThrottle: false,
        ...options,
      } as OktopostConfig);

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
      [{ shareThrottle: 'no' }, 'shareThrottle must be a boolean, got "no"'],
      [{ shareThrottle: 0 }, 'shareThrottle must be a boolean, got 0'],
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
      { option: 'accountId', value: ' 001000000000001' },
      { option: 'apiKey', value: 'secret\n' },
    ])('rejects white space around $option without repeating it', ({ option, value }) => {
      const error = thrownBy(construct({ [option]: value }));
      expect(error).toBeInstanceOf(OktopostConfigError);
      expect(error).toMatchObject({ message: `${option} must not start or end with white space` });
    });

    it('describes an option whose Proxy traps throw without running them', () => {
      const trap = () => {
        throw new Error('trap');
      };
      const region = new Proxy({}, { get: trap, getPrototypeOf: trap, ownKeys: trap });

      const error = thrownBy(construct({ region }));

      expect(error).toBeInstanceOf(OktopostConfigError);
      expect(error).toMatchObject({ message: "region must be 'us' or 'eu', got an object" });
    });

    it.each([
      'api.oktopost.com/v2',
      'ftp://api.oktopost.com/v2',
      'https://user:secret@api.oktopost.com/v2',
      'https://user@api.oktopost.com/v2',
      'https://:secret@api.oktopost.com/v2',
      'https://api.oktopost.com/v2?debug=1',
      'https://api.oktopost.com/v2#top',
      'https://api.oktopost.com/v2 ',
      '\nhttps://api.oktopost.com/v2',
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
      { shareThrottle: false },
    ])('accepts %o', (options) => {
      expect(construct(options)).not.toThrow();
    });

    it.each([
      'http://api.oktopost.com/v2',
      'http://localhost.example.com/v2',
      'http://127.0.0.2/v2',
      'http://[::2]/v2',
    ])('rejects the plain http baseUrl %s, which would send the API key unencrypted', (baseUrl) => {
      const error = thrownBy(construct({ baseUrl }));
      expect(error).toBeInstanceOf(OktopostConfigError);
      expect(error).toMatchObject({
        message:
          'baseUrl must be an absolute https URL without credentials, query, fragment or white space (http only for localhost, 127.0.0.1 or [::1])',
      });
    });

    it.each([
      ['http://localhost:8080/v2', 'http://localhost:8080/v2/me'],
      ['http://127.0.0.1:3000/v2', 'http://127.0.0.1:3000/v2/me'],
      ['http://[::1]:8080/v2', 'http://[::1]:8080/v2/me'],
    ])('sends to the plain http baseUrl %s on this machine', async (baseUrl, url) => {
      const fetch = vi.fn<typeof globalThis.fetch>(async () =>
        Response.json({ Result: true, User: {}, Account: {} }),
      );

      await construct({ baseUrl, fetch })().me();

      expect(String(fetch.mock.calls[0][0])).toBe(url);
    });

    it('ignores region when baseUrl is given', async () => {
      const fetch = vi
        .fn()
        .mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));

      await construct({ region: 'US', baseUrl: 'https://proxy.example.com/v2', fetch })().me();

      expect(String(fetch.mock.calls[0][0])).toBe('https://proxy.example.com/v2/me');
    });

    it.each([null, undefined])('treats %s options as not set', async (unset) => {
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
          region: unset,
          baseUrl: unset,
          timeout: unset,
          maxRetries: unset,
          maxRateLimitWaitMs: unset,
          retryWritesOnServerError: unset,
          shareThrottle: unset,
          fetch: unset,
          onRequest: unset,
          onResponse: unset,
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

  it('sends through the globalThis.fetch in place at the time of the request', async () => {
    const atConstruction = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValue(new Error('the fetch replaced after the client was built'));
    const atRequest = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));
    vi.stubGlobal('fetch', atConstruction);
    try {
      const client = new Oktopost({
        accountId: 'id',
        apiKey: 'key',
        maxRetries: 0,
        shareThrottle: false,
      });
      vi.stubGlobal('fetch', atRequest);
      await client.me();
    } finally {
      vi.unstubAllGlobals();
    }

    expect(atConstruction).not.toHaveBeenCalled();
    expect(atRequest).toHaveBeenCalledTimes(1);
    expect(String(atRequest.mock.calls[0][0])).toBe('https://api.oktopost.com/v2/me');
  });

  it('throws OktopostConfigError, before any attempt, when there is no fetch to send with', async () => {
    const onRequest = vi.fn();
    vi.stubGlobal('fetch', undefined);
    let error: unknown;
    try {
      const client = new Oktopost({ accountId: 'id', apiKey: 'key', onRequest });
      error = await client.me().catch((e: unknown) => e);
    } finally {
      vi.unstubAllGlobals();
    }

    expect(error).toBeInstanceOf(OktopostConfigError);
    expect(error).toMatchObject({
      message: 'This runtime has no global fetch: pass the fetch option',
    });
    expect(onRequest).not.toHaveBeenCalled();
  });

  it('uses US base URL by default', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));

    const client = new Oktopost({ accountId: 'id', apiKey: 'key', shareThrottle: false, fetch });
    await client.me();

    const [url] = fetch.mock.calls[0];
    expect(url).toBe('https://api.oktopost.com/v2/me');
  });

  it('uses EU base URL when region is eu', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));

    const client = new Oktopost({
      accountId: 'id',
      apiKey: 'key',
      region: 'eu',
      shareThrottle: false,
      fetch,
    });
    await client.me();

    const [url] = fetch.mock.calls[0];
    expect(url).toBe('https://eu-api.oktopost.com/v2/me');
  });

  it('uses custom baseUrl when provided', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));

    const client = new Oktopost({
      accountId: 'id',
      apiKey: 'key',
      baseUrl: 'https://custom.api.com/v2',
      shareThrottle: false,
      fetch,
    });
    await client.me();

    const [url] = fetch.mock.calls[0];
    expect(url).toBe('https://custom.api.com/v2/me');
  });

  it.each([
    ['https://proxy.example.com/v2/', 'https://proxy.example.com/v2/me'],
    ['https://proxy.example.com/v2//', 'https://proxy.example.com/v2/me'],
    ['https://proxy.example.com/', 'https://proxy.example.com/me'],
  ])('strips the trailing slashes of the baseUrl %s and adds no /v2', async (baseUrl, url) => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));

    await new Oktopost({
      accountId: 'id',
      apiKey: 'key',
      baseUrl,
      shareThrottle: false,
      fetch,
    }).me();

    expect(String(fetch.mock.calls[0][0])).toBe(url);
  });

  it('me() calls GET /me', async () => {
    const fetch = vi.fn().mockResolvedValue(
      Response.json({
        Result: true,
        User: { Id: '001', Name: 'John', Email: 'john@test.com', LastLogin: '2024-01-01' },
        Account: { Id: '002', Name: 'Acme' },
      }),
    );

    const client = new Oktopost({ accountId: 'id', apiKey: 'key', shareThrottle: false, fetch });
    const result = await client.me();

    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('https://api.oktopost.com/v2/me');
    expect(init).toMatchObject({ method: 'GET' });
    expect(result.User.Name).toBe('John');
    expect(result.Account.Name).toBe('Acme');
  });

  it('getHttpClient sends a path the SDK does not cover with the credentials and hooks of the client', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () =>
      Response.json({ Result: true, Item: { Id: 'x1' } }),
    );
    const onRequest = vi.fn();
    const client = new Oktopost({
      accountId: 'id',
      apiKey: 'key',
      shareThrottle: false,
      fetch,
      onRequest,
    });

    const body = await client
      .getHttpClient()
      .post('/uncovered', { name: 'a b' }, { timeout: 5_000 });

    expect(body).toEqual({ Result: true, Item: { Id: 'x1' } });
    const [url, init] = fetch.mock.calls[0];
    expect(String(url)).toBe('https://api.oktopost.com/v2/uncovered');
    expect(init).toMatchObject({
      method: 'POST',
      body: 'name=a+b',
      headers: { Authorization: 'Basic aWQ6a2V5' },
    });
    expect(onRequest).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', url: 'https://api.oktopost.com/v2/uncovered' }),
    );
  });

  it('passes onRequest and onResponse hooks', async () => {
    const onRequest = vi.fn();
    const onResponse = vi.fn();
    const fetch = vi.fn().mockResolvedValue(Response.json({ Result: true, User: {}, Account: {} }));

    const client = new Oktopost({
      accountId: 'id',
      apiKey: 'key',
      shareThrottle: false,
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
      shareThrottle: false,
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

  describe('timeout and maxRetries', () => {
    const me = () => Response.json({ Result: true, User: {}, Account: {} });
    const serverError = () => Response.json({ Result: false, Errors: [] }, { status: 500 });
    // A proxy or load balancer in front of the API can answer with a page of its own.
    const unavailable = () =>
      new Response('<html><body><h1>503 Service Temporarily Unavailable</h1></body></html>', {
        status: 503,
      });
    // The API sends no Retry-After with this answer. A proxy in between can add one, and the client
    // waits for it.
    const tooManyRequests = (retryAfter: string) =>
      new Response('Too Many Requests', { status: 429, headers: { 'Retry-After': retryAfter } });

    const clientWith = (fetch: typeof globalThis.fetch, options: Partial<OktopostConfig> = {}) =>
      new Oktopost({ accountId: 'id', apiKey: 'key', fetch, ...options });

    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it.each([
      ['30000 ms by default', {}, 30_000],
      ['the timeout the client was given', { timeout: 10_000 }, 10_000],
    ])('gives an attempt %s before it times out', async (_case, options, timeout) => {
      const fetch = vi.fn<typeof globalThis.fetch>(
        (_input, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
          }),
      );
      let settled = false;
      const outcome = clientWith(fetch, { maxRetries: 0, ...options })
        .me()
        .catch((e: unknown) => e)
        .finally(() => {
          settled = true;
        });

      await vi.advanceTimersByTimeAsync(timeout - 1);
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(settled).toBe(true);

      const error = await outcome;
      expect(error).toBeInstanceOf(OktopostTimeoutError);
      expect(error).toMatchObject({ message: `Request to GET /me timed out after ${timeout}ms` });
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['4 times by default: once, then 3 resends', {}, 4],
      ['once with maxRetries 0', { maxRetries: 0 }, 1],
      ['3 times with maxRetries 2', { maxRetries: 2 }, 3],
    ])('sends a GET answered with a 503 %s', async (_case, options, sends) => {
      const fetch = vi.fn<typeof globalThis.fetch>(async () => unavailable());

      const outcome = clientWith(fetch, options)
        .me()
        .catch((e: unknown) => e);
      await vi.advanceTimersByTimeAsync(60_000);

      expect(await outcome).toMatchObject({ name: 'OktopostApiError', statusCode: 503 });
      expect(fetch).toHaveBeenCalledTimes(sends);
    });

    it('resends a failed GET after 1 s, 2 s and 4 s, each plus up to 1 s of jitter', async () => {
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
      const start = Date.now();
      const sentAt: number[] = [];
      const fetch = vi.fn<typeof globalThis.fetch>(async () => {
        sentAt.push(Date.now() - start);
        return serverError();
      });

      const outcome = clientWith(fetch)
        .me()
        .catch((e: unknown) => e);
      await vi.advanceTimersByTimeAsync(60_000);
      await outcome;

      expect(sentAt).toEqual([0, 1_500, 4_000, 8_500]);
    });

    it('waits a Retry-After of 60 s, then resends', async () => {
      const fetch = vi
        .fn<typeof globalThis.fetch>()
        .mockResolvedValueOnce(tooManyRequests('60'))
        .mockResolvedValueOnce(me());

      const outcome = clientWith(fetch).me();
      await vi.advanceTimersByTimeAsync(59_999);
      expect(fetch).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);

      await expect(outcome).resolves.toEqual({ User: {}, Account: {} });
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('throws a Retry-After of 61 s without waiting', async () => {
      const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValueOnce(tooManyRequests('61'));

      let error: unknown;
      clientWith(fetch)
        .me()
        .catch((e: unknown) => {
          error = e;
        });
      await vi.advanceTimersByTimeAsync(1);

      expect(error).toBeInstanceOf(OktopostRateLimitError);
      expect(error).toMatchObject({ retryAfter: 61 });
      expect(fetch).toHaveBeenCalledTimes(1);
    });
  });
});

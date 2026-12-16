import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { BaseHttpClient } from '../../../src/http/base-client.js';
import { version } from '../../../package.json';
import {
  OktopostError,
  OktopostArgumentError,
  OktopostAuthError,
  OktopostPermissionError,
  OktopostNotFoundError,
  OktopostRateLimitError,
  OktopostTimeoutError,
  OktopostApiError,
  OktopostResponseBodyError,
  OktopostHookError,
  OktopostConnectionError,
} from '../../../src/http/errors.js';
import type { OktopostRequestInfo, OktopostResponseInfo } from '../../../src/http/config.js';
import { onRealTime, settledOnFakeClock } from '../../helpers/fake-clock.js';

function createClient(overrides: Partial<Parameters<typeof createClientFull>[0]> = {}) {
  return createClientFull(overrides);
}

function createClientFull(
  overrides: {
    fetch?: typeof globalThis.fetch;
    onRequest?: (info: OktopostRequestInfo) => void;
    onResponse?: (info: OktopostResponseInfo) => void;
    timeout?: number;
    maxRetries?: number;
    baseUrl?: string;
    accountId?: string;
    apiKey?: string;
  } = {},
) {
  return new BaseHttpClient({
    baseUrl: overrides.baseUrl ?? 'https://api.oktopost.com/v2',
    accountId: overrides.accountId ?? 'testAccount',
    apiKey: overrides.apiKey ?? 'testKey',
    timeout: overrides.timeout ?? 30_000,
    maxRetries: overrides.maxRetries ?? 0,
    shareThrottle: false,
    fetch: overrides.fetch,
    onRequest: overrides.onRequest,
    onResponse: overrides.onResponse,
  });
}

function mockFetch(status: number, body: unknown, headers: Record<string, string> = {}) {
  return vi.fn().mockImplementation(async () => response(status, body, headers));
}

function response(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers });
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('BaseHttpClient', () => {
  it('sends the credentials as UTF-8 in a Basic Authorization header', async () => {
    const fetch = mockFetch(200, { Result: true });
    const accountId = 'testAccount';
    const apiKey = 'kéy-ключ-🔑';
    const client = createClient({ fetch, accountId, apiKey });

    await client.get('/me');

    const [, options] = fetch.mock.calls[0];
    expect(options.headers.Authorization).toBe('Basic dGVzdEFjY291bnQ6a8OpeS3QutC70Y7Rhy3wn5SR');
  });

  it('sends Accept, a User-Agent naming the package version and Authorization, and nothing else, on a GET', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.get('/me');

    const [, options] = fetch.mock.calls[0];
    expect(options.headers).toEqual({
      Accept: 'application/json',
      'User-Agent': `oktopost-node/${version}`,
      Authorization: 'Basic dGVzdEFjY291bnQ6dGVzdEtleQ==',
    });
  });

  it('builds correct URL with query params', async () => {
    const fetch = mockFetch(200, { Result: true, Items: [], Total: 0 });
    const client = createClient({ fetch });

    await client.get('/campaign', { status: 'active', _count: 100 });

    const [url] = fetch.mock.calls[0];
    expect(url).toContain('status=active');
    expect(url).toContain('_count=100');
  });

  it('skips null and undefined params', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.get('/campaign', { status: 'active', filter: null, extra: undefined });

    const [url] = fetch.mock.calls[0];
    expect(url).toContain('status=active');
    expect(url).not.toContain('filter');
    expect(url).not.toContain('extra');
  });

  it('sends form-encoded POST body', async () => {
    const fetch = mockFetch(200, { Result: true, Campaign: {} });
    const client = createClient({ fetch });

    await client.post('/campaign', { name: 'Test', url: 'https://example.com' });

    const [, options] = fetch.mock.calls[0];
    expect(options.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
    expect(options.body).toContain('name=Test');
    expect(options.body).toContain('url=https');
  });

  it('distinguishes empty-string from undefined in form body (clears vs omits)', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.request('PUT', '/calendar/custom-events', {
      body: { id: '0ce000000000001', campaignIds: '' },
    });

    const [, withEmpty] = fetch.mock.calls[0];
    const decodedEmpty = new URLSearchParams(withEmpty.body as string);
    expect(decodedEmpty.has('campaignIds')).toBe(true);
    expect(decodedEmpty.get('campaignIds')).toBe('');

    await client.request('PUT', '/calendar/custom-events', {
      body: { id: '0ce000000000001', campaignIds: undefined },
    });

    const [, withUndefined] = fetch.mock.calls[1];
    const decodedUndefined = new URLSearchParams(withUndefined.body as string);
    expect(decodedUndefined.has('campaignIds')).toBe(false);
  });

  it('drops empty arrays from form body', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.post('/example', { campaignIds: [] });

    const [, options] = fetch.mock.calls[0];
    const decoded = new URLSearchParams(options.body as string);
    expect(decoded.has('campaignIds')).toBe(false);
    expect(decoded.has('campaignIds[]')).toBe(false);
  });

  it('bracket-encodes nested objects and arrays in form body', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.post('/example', { filters: { campaigns: ['001', '002'] } });

    const [, options] = fetch.mock.calls[0];
    const decoded = new URLSearchParams(options.body as string);
    expect(decoded.getAll('filters[campaigns][]')).toEqual(['001', '002']);
  });

  it('sends PUT params on the query string, with no body', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.put('/stream/00F000000000001', { position: 2 });

    const [url, options] = fetch.mock.calls[0];
    expect(options.method).toBe('PUT');
    expect(url).toBe('https://api.oktopost.com/v2/stream/00F000000000001?position=2');
    expect(options.body).toBeUndefined();
    expect(options.headers['Content-Type']).toBeUndefined();
  });

  it('handles DELETE requests', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.delete('/campaign/123');

    const [url, options] = fetch.mock.calls[0];
    expect(options.method).toBe('DELETE');
    expect(url).toBe('https://api.oktopost.com/v2/campaign/123');
    expect(options.body).toBeUndefined();
  });

  it('sends DELETE params on the query string, with no body', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.delete('/advocate/00A000000000001', { boardId: 'BRD000000000001' });

    const [url, options] = fetch.mock.calls[0];
    expect(options.method).toBe('DELETE');
    expect(url).toBe(
      'https://api.oktopost.com/v2/advocate/00A000000000001?boardId=BRD000000000001',
    );
    expect(options.body).toBeUndefined();
    expect(options.headers['Content-Type']).toBeUndefined();
  });

  it('request sends its query on the URL and its body as a form, independently', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.request('PUT', '/calendar/custom-events', {
      query: { id: '0ce000000000001' },
      body: { title: 'Launch week' },
    });

    const [url, options] = fetch.mock.calls[0];
    expect(options.method).toBe('PUT');
    expect(url).toBe('https://api.oktopost.com/v2/calendar/custom-events?id=0ce000000000001');
    expect(options.body).toBe('title=Launch+week');
    expect(options.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
  });

  it('rejects a GET with a body without calling onRequest or fetch, and does not retry', async () => {
    const fetch = mockFetch(200, { Result: true });
    const onRequest = vi.fn();
    const client = createClient({ fetch, onRequest, maxRetries: 3 });

    const sent = client.request('GET', '/campaign', { body: { status: 'active' } });

    await expect(sent).rejects.toThrow(OktopostArgumentError);
    await expect(sent).rejects.toThrow(
      'A GET cannot carry a body: send the parameters of GET /campaign as query',
    );
    expect(onRequest).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ['get', 'GET me', (client: BaseHttpClient) => client.get('me')],
    ['post', 'POST tag', (client: BaseHttpClient) => client.post('tag', { tag: 'Launch' })],
    ['put', 'PUT tag/x', (client: BaseHttpClient) => client.put('tag/x', { tag: 'Launch' })],
    ['delete', 'DELETE tag/x', (client: BaseHttpClient) => client.delete('tag/x')],
    ['request', 'GET me', (client: BaseHttpClient) => client.request('GET', 'me')],
  ])(
    '%s rejects a path without the leading slash before calling onRequest or fetch',
    async (_method, request, call) => {
      const fetch = mockFetch(200, { Result: true });
      const onRequest = vi.fn();
      const client = createClient({
        baseUrl: 'https://proxy.example.com',
        fetch,
        onRequest,
        maxRetries: 3,
      });

      const sent = call(client);

      await expect(sent).rejects.toThrow(OktopostArgumentError);
      await expect(sent).rejects.toThrow(
        `Cannot send ${request}: the path must start with /, since it is appended to baseUrl`,
      );
      expect(onRequest).not.toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it.each([
    [302, OktopostApiError],
    [401, OktopostAuthError],
    [403, OktopostPermissionError],
    [404, OktopostNotFoundError],
  ])(
    'maps a %i whose body stalls to its error once the timeout ends the read',
    async (status, ErrorClass) => {
      const fetch = vi.fn<typeof globalThis.fetch>(async (_input, init) => {
        const signal = init?.signal;
        const body = new ReadableStream({
          start(controller) {
            signal?.addEventListener('abort', () => controller.error(signal.reason));
          },
        });
        return new Response(body, { status });
      });
      const client = createClient({ fetch, timeout: 50, maxRetries: 1 });
      vi.useFakeTimers();
      const start = Date.now();

      const error = await settledOnFakeClock(client.get('/campaign/999'));

      expect(error).toBeInstanceOf(ErrorClass);
      expect(Date.now() - start).toBe(50);
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );

  it('maps a 401 whose body cannot be read to its error', async () => {
    const fetch = vi.fn().mockResolvedValue({
      status: 401,
      text: vi.fn().mockRejectedValue(new Error('body stream already read')),
      headers: new Headers(),
    });
    const client = createClient({ fetch, maxRetries: 1 });

    await expect(client.get('/campaign/999')).rejects.toThrow(OktopostAuthError);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('passes empty headers to the response hook for a minimal fetch response', async () => {
    const fetch = vi.fn().mockResolvedValue({ status: 200, text: async () => '{"Result":true}' });
    const onResponse = vi.fn();
    const client = createClientFull({ fetch, onResponse });
    await expect(client.post('/campaign', {})).resolves.toEqual({ Result: true });
    expect(onResponse).toHaveBeenCalledWith(expect.objectContaining({ headers: {} }));
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('does not resend a GET whose headers cannot be listed for onResponse', async () => {
    const headers = { get: () => null } as unknown as Headers;
    const res = { status: 200, ok: true, headers, text: async () => '{"Result":true}' };
    const fetch = vi.fn().mockResolvedValue(res as unknown as Response);
    const client = createClientFull({ fetch, maxRetries: 2, onResponse: vi.fn() });

    const error = await client.get('/campaign').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostError);
    expect(error).not.toBeInstanceOf(OktopostHookError);
    expect(error).toMatchObject({ statusCode: 200, cause: expect.any(TypeError) });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('reads the whole body of a 429 before throwing', async () => {
    const res = response(429, 'Too Many Requests');
    const client = createClient({ fetch: vi.fn().mockResolvedValue(res) });

    await expect(client.get('/campaign')).rejects.toThrow(OktopostRateLimitError);
    expect(res.bodyUsed).toBe(true);
  });

  it('maps a plain-text 429 to a burst OktopostRateLimitError with Retry-After', async () => {
    const fetch = mockFetch(429, 'Too Many Requests', { 'Retry-After': '30' });
    const client = createClient({ fetch });

    const error = await client.get('/campaign').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostRateLimitError);
    expect(error).toMatchObject({
      message: 'Too Many Requests',
      statusCode: 429,
      limit: 'burst',
      retryAfter: 30,
    });
  });

  it('keeps the text of a plain-text 429 body as the message', async () => {
    const fetch = mockFetch(429, 'Blocked for 15 minutes');
    const client = createClient({ fetch });

    await expect(client.get('/campaign')).rejects.toMatchObject({
      message: 'Blocked for 15 minutes',
    });
  });

  it('caps the message taken from a plain-text 429 body', async () => {
    const page = `<html>${'Rate limited by the proxy. '.repeat(20)}</html>`;
    const client = createClient({ fetch: mockFetch(429, page) });

    await expect(client.get('/campaign')).rejects.toMatchObject({
      message: page.slice(0, 200),
      limit: 'burst',
    });
  });

  it('reads the message of a JSON 429 body', async () => {
    const fetch = mockFetch(429, {
      Result: false,
      Errors: { API: { BurstLimit: 'Account blocked' } },
    });
    const client = createClient({ fetch });

    await expect(client.get('/campaign')).rejects.toMatchObject({
      message: 'Account blocked',
      limit: 'burst',
      retryAfter: undefined,
    });
  });

  it('maps a JSON 429 without a known code to a burst OktopostRateLimitError', async () => {
    const fetch = mockFetch(429, { Result: false, Errors: { API: { Error: 'Slow down' } } });
    const client = createClient({ fetch });

    await expect(client.get('/campaign')).rejects.toMatchObject({
      message: 'Slow down',
      limit: 'burst',
    });
  });

  it('maps a 429 carrying Errors.API.RateLimit to a plan OktopostRateLimitError', async () => {
    const errors = { API: { RateLimit: 'Rate limit exceeded' } };
    const fetch = mockFetch(429, { Result: false, Errors: errors }, { 'Retry-After': '3725' });
    const client = createClient({ fetch });

    await expect(client.get('/campaign')).rejects.toMatchObject({
      message: 'Rate limit exceeded',
      statusCode: 429,
      limit: 'plan',
      retryAfter: 3725,
      errors,
    });
  });

  it('maps a 429 whose body cannot be read to a burst OktopostRateLimitError', async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: vi.fn().mockRejectedValue(new Error('body stream already read')),
      headers: new Headers(),
    });
    const client = createClient({ fetch });

    await expect(client.get('/campaign')).rejects.toMatchObject({
      message: 'Too Many Requests',
      statusCode: 429,
      limit: 'burst',
    });
  });

  it('retries a rate limit after its Retry-After', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(response(429, 'Too Many Requests', { 'Retry-After': '2' }))
      .mockResolvedValueOnce(response(200, { Result: true, Campaigns: [] }));
    const client = createClient({ fetch, maxRetries: 1 });

    vi.useFakeTimers();
    try {
      const promise = client.get('/campaign');
      await vi.advanceTimersByTimeAsync(1_999);
      expect(fetch).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      await expect(promise).resolves.toEqual({ Result: true, Campaigns: [] });
    } finally {
      vi.useRealTimers();
    }
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('retries a POST using Retry-After when a custom fetch times out reading a 429 body', async () => {
    const transport = vi
      .fn<typeof globalThis.fetch>()
      .mockImplementationOnce(async (_input, init) => {
        const signal = init?.signal;
        const body = new ReadableStream({
          start(controller) {
            signal?.addEventListener('abort', () => controller.error(signal.reason), {
              once: true,
            });
          },
        });
        return new Response(body, { status: 429, headers: { 'Retry-After': '2' } });
      })
      .mockResolvedValueOnce(response(200, { Result: true }));
    const fetch: typeof globalThis.fetch = (input, init) => transport(input, init);
    const timeout = 100;
    const client = createClient({ fetch, timeout, maxRetries: 1 });

    vi.useFakeTimers();
    try {
      const promise = client.post('/campaign', { Name: 'Campaign' });
      await vi.advanceTimersByTimeAsync(timeout);
      expect(transport.mock.calls[0][1]?.signal?.aborted).toBe(true);

      await vi.advanceTimersByTimeAsync(1_999);
      expect(transport).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);

      expect(transport).toHaveBeenCalledTimes(2);
      expect(transport.mock.calls[1][1]).toMatchObject({ method: 'POST', body: 'Name=Campaign' });
      await expect(promise).resolves.toEqual({ Result: true });
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(['null', '"text"', '42', 'true', 'false'])(
    'throws the parse error for the JSON %s, which is not an object',
    async (body) => {
      const client = createClient({ fetch: mockFetch(200, body) });

      const error = await client.get('/campaign').catch((e: unknown) => e);

      expect(error).toBeInstanceOf(OktopostError);
      expect(error).not.toBeInstanceOf(OktopostApiError);
      expect(error).toMatchObject({
        statusCode: 200,
        message: `Failed to parse JSON response from GET /campaign (status 200): ${body}`,
      });
    },
  );

  it.each([
    ['the JSON true', 'true'],
    ['Result false', { Result: false, Errors: { Campaign: { Name: 'Name is required' } } }],
  ])('sends a POST once when a 200 carries %s', async (_case, body) => {
    const fetch = mockFetch(200, body);
    const client = createClient({ fetch, maxRetries: 1 });

    await expect(client.post('/campaign', { name: 'Campaign' })).rejects.toMatchObject({
      statusCode: 200,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  function resetBodyFetch(reset: Error) {
    return vi.fn().mockImplementation(
      async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.error(reset);
            },
          }),
          { status: 200 },
        ),
    );
  }

  it('resends a GET whose body fails to read', async () => {
    const fetch = resetBodyFetch(new Error('socket hang up'));
    const client = createClient({ fetch, maxRetries: 1 });
    vi.useFakeTimers();

    const error = await settledOnFakeClock(client.get('/campaign'));

    expect(error).toBeInstanceOf(OktopostResponseBodyError);
    expect(error).toMatchObject({
      message: 'Failed to read the response body of GET /campaign (status 200)',
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each([200, 503])(
    'wraps an error of the onResponse hook after a %i and does not resend the GET',
    async (status) => {
      const hookError = new Error('hook bug');
      const fetch = mockFetch(status, { Result: true });
      const client = createClientFull({
        fetch,
        maxRetries: 1,
        onResponse: () => {
          throw hookError;
        },
      });

      const error = await client.get('/campaign').catch((e: unknown) => e);

      expect(error).toBeInstanceOf(OktopostHookError);
      expect(error).toMatchObject({
        name: 'OktopostHookError',
        hook: 'onResponse',
        statusCode: status,
        message: `The onResponse hook failed for GET /campaign (status ${status})`,
        cause: hookError,
      });
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );

  it('wraps an error of the onRequest hook and sends nothing', async () => {
    const hookError = new Error('hook bug');
    const fetch = mockFetch(200, { Result: true });
    const client = createClientFull({
      fetch,
      maxRetries: 1,
      onRequest: () => {
        throw hookError;
      },
    });

    const error = await client.get('/campaign').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostHookError);
    expect(error).toMatchObject({
      hook: 'onRequest',
      statusCode: undefined,
      message: 'The onRequest hook failed for GET /campaign',
      cause: hookError,
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('keeps the cause of a body that fails to read, and does not resend the POST', async () => {
    const reset = new Error('socket hang up');
    const fetch = resetBodyFetch(reset);
    const client = createClient({ fetch, maxRetries: 1 });

    const error = await client.post('/campaign', { name: 'Campaign' }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostResponseBodyError);
    expect(error).toMatchObject({
      name: 'OktopostResponseBodyError',
      statusCode: 200,
      message: 'Failed to read the response body of POST /campaign (status 200)',
      cause: reset,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([413, 502])(
    'throws an OktopostApiError with the start of the body for a %i with the page of a gateway',
    async (status) => {
      const html = `<html><body>${'Not from the API '.repeat(30)}</body></html>`;
      const client = createClient({ fetch: mockFetch(status, html) });

      const error = await client.get('/campaign').catch((e: unknown) => e);

      expect(error).toBeInstanceOf(OktopostApiError);
      expect(error).toMatchObject({
        statusCode: status,
        message: `Failed to parse JSON response from GET /campaign (status ${status}): ${html.slice(0, 200)}`,
        messages: [],
        errors: undefined,
        codes: undefined,
      });
    },
  );

  it('reports an empty unparseable body without an excerpt', async () => {
    const fetch = mockFetch(200, '');
    const client = createClient({ fetch });

    await expect(client.get('/campaign')).rejects.toThrow(
      /^Failed to parse JSON response from GET \/campaign \(status 200\)$/,
    );
  });

  it('handles Result: false in response', async () => {
    const fetch = mockFetch(200, {
      Result: false,
      Errors: { API: { Error: 'Campaign not found' } },
    });
    const client = createClient({ fetch });

    await expect(client.get('/campaign/123')).rejects.toThrow('Campaign not found');
  });

  it('handles non-ok status with error body', async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: vi
        .fn()
        .mockResolvedValue(
          JSON.stringify({ Result: true, Errors: { API: { Error: 'Server err' } } }),
        ),
      headers: new Map(),
    });
    const client = createClient({ fetch: fetchFn });

    await expect(client.get('/test')).rejects.toThrow(OktopostApiError);
  });

  it('calls onRequest hook', async () => {
    const fetch = mockFetch(200, { Result: true });
    const onRequest = vi.fn();
    const client = createClient({ fetch, onRequest });

    await client.get('/me', { fields: 'Id' });

    expect(onRequest.mock.calls).toEqual([
      [
        {
          method: 'GET',
          url: 'https://api.oktopost.com/v2/me?fields=Id',
          headers: { Accept: 'application/json', 'User-Agent': `oktopost-node/${version}` },
          body: undefined,
          attempt: 1,
        },
      ],
    ]);
  });

  it('calls onResponse hook', async () => {
    const fetch = mockFetch(200, { Result: true });
    const onResponse = vi.fn();
    const client = createClient({ fetch, onResponse });

    await client.get('/me');

    expect(onResponse.mock.calls).toEqual([
      [
        {
          status: 200,
          headers: { 'content-type': 'text/plain;charset=UTF-8' },
          body: { Result: true },
          durationMs: expect.any(Number),
          attempt: 1,
        },
      ],
    ]);
  });

  function fetchRejectingOnAbort(abortError: () => unknown) {
    return vi.fn().mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(abortError()), { once: true });
        }),
    );
  }

  it.each([
    ['a DOMException', () => new DOMException('The operation was aborted', 'AbortError')],
    [
      'its own abort error',
      () => Object.assign(new Error('The user aborted a request.'), { name: 'AbortError' }),
    ],
    ['a TypeError', () => new TypeError('fetch failed')],
  ])(
    'turns a fetch that rejects with %s on timeout into OktopostTimeoutError',
    async (_c, make) => {
      const fetchError = make();
      const client = createClient({ fetch: fetchRejectingOnAbort(() => fetchError), timeout: 20 });
      vi.useFakeTimers();

      const error = await settledOnFakeClock(client.get('/slow'));

      expect(error).toBeInstanceOf(OktopostTimeoutError);
      expect(error).toMatchObject({ statusCode: undefined, cause: fetchError });
    },
  );

  it('does not resend a POST that timed out before the headers', async () => {
    const fetch = fetchRejectingOnAbort(() => new DOMException('aborted', 'AbortError'));
    const client = createClient({ fetch, timeout: 20, maxRetries: 1 });
    vi.useFakeTimers();

    const error = await settledOnFakeClock(client.post('/campaign', { name: 'Campaign' }));

    expect(error).toBeInstanceOf(OktopostTimeoutError);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('clears its timeout timer once a request settles', async () => {
    vi.useFakeTimers();
    try {
      const client = createClient({
        fetch: vi
          .fn()
          .mockResolvedValueOnce(response(200, { Result: true }))
          .mockResolvedValueOnce(response(200, 'not json')),
      });

      await client.get('/campaign');
      expect(vi.getTimerCount()).toBe(0);

      const failed = client.get('/campaign').catch((e: unknown) => e);
      await vi.advanceTimersByTimeAsync(20);
      expect(await failed).toBeInstanceOf(OktopostError);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('skips null/undefined values in form body', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.post('/test', { name: 'valid', empty: null, missing: undefined });

    const [, options] = fetch.mock.calls[0];
    expect(options.body).toContain('name=valid');
    expect(options.body).not.toContain('empty');
    expect(options.body).not.toContain('missing');
  });

  it('does not set body for GET requests', async () => {
    const fetch = mockFetch(200, { Result: true });
    const client = createClient({ fetch });

    await client.get('/test');

    const [, options] = fetch.mock.calls[0];
    expect(options.body).toBeUndefined();
  });

  it('uses globalThis.fetch when no custom fetch provided', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = mockFetch(200, { Result: true });

    try {
      const client = new BaseHttpClient({
        baseUrl: 'https://api.oktopost.com/v2',
        accountId: 'acc',
        apiKey: 'key',
        timeout: 30_000,
        maxRetries: 0,
      });

      await client.get('/me');
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it.each([
    ['an error', new TypeError('network error')],
    ['a DOMException that is not AbortError', new DOMException('some error', 'NotAllowedError')],
  ])('wraps %s thrown by fetch in OktopostConnectionError', async (_case, thrown) => {
    const client = createClient({ fetch: vi.fn().mockRejectedValue(thrown) });

    const error = await client.get('/test').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostConnectionError);
    expect(error).toMatchObject({ cause: thrown, statusCode: undefined, code: undefined });
  });

  describe('a body that stalls after the headers on a real socket', () => {
    const TIMEOUT = 50;
    let server: Server;
    let baseUrl: string;
    let requests = 0;

    beforeAll(async () => {
      server = createServer((req, res) => {
        requests++;
        const status = req.url?.endsWith('/rate-limited') ? 429 : 200;
        res.writeHead(status, { 'Content-Type': 'application/json', 'Retry-After': '5' });
        res.write('{"Result":');
      });
      await once(server.listen(0, '127.0.0.1'), 'listening');
      baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });

    beforeEach(() => {
      requests = 0;
      vi.useFakeTimers();
    });

    afterAll(async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    });

    function realFetchClient(maxRetries: number) {
      let started = 0;
      let headers = 0;
      const client = new BaseHttpClient({
        baseUrl,
        accountId: 'testAccount',
        apiKey: 'testKey',
        timeout: TIMEOUT,
        maxRetries,
        shareThrottle: false,
        fetch: async (input, init) => {
          started++;
          const answer = await globalThis.fetch(input, init);
          headers++;
          return answer;
        },
      });
      return { client, sent: () => started, answered: () => headers };
    }

    it('times out instead of waiting for the body forever, and does not resend a POST', async () => {
      const { client, answered } = realFetchClient(1);

      const outcome = client.post('/campaign', { name: 'Campaign' }).catch((e: unknown) => e);
      await onRealTime(() => answered() === 1);
      const error = await settledOnFakeClock(outcome);

      expect(error).toMatchObject({
        name: 'OktopostTimeoutError',
        statusCode: 200,
        cause: expect.objectContaining({ name: 'AbortError' }),
      });
      expect(requests).toBe(1);
    });

    it('resends a GET whose body timed out', async () => {
      const { client, sent, answered } = realFetchClient(1);

      const outcome = client.get('/campaign').catch((e: unknown) => e);
      await onRealTime(() => answered() === 1);
      while (sent() < 2) {
        await vi.advanceTimersToNextTimerAsync();
      }
      await onRealTime(() => answered() === 2);
      const error = await settledOnFakeClock(outcome);

      expect(error).toMatchObject({ name: 'OktopostTimeoutError', statusCode: 200 });
      expect(requests).toBe(2);
    });

    it('still throws the rate limit of a 429 whose body stalls', async () => {
      const { client, answered } = realFetchClient(0);

      const outcome = client.get('/rate-limited').catch((e: unknown) => e);
      await onRealTime(() => answered() === 1);

      expect(await settledOnFakeClock(outcome)).toMatchObject({
        name: 'OktopostRateLimitError',
        message: 'Too Many Requests',
        retryAfter: 5,
      });
    });
  });
});

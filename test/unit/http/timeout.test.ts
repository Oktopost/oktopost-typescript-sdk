import { Oktopost } from '../../../src/client.js';
import {
  OktopostAbortError,
  OktopostRateLimitError,
  OktopostTimeoutError,
} from '../../../src/http/errors.js';

const TRACE_ID = 'r7Kq2xPa';
const TIMEOUT = 1_000;
const LONGEST_FIRST_BACKOFF_MS = 2_000;

function clientWith(
  fetch: typeof globalThis.fetch,
  options: { timeout?: number; maxRetries?: number; retryWritesOnServerError?: boolean } = {},
) {
  return new Oktopost({
    accountId: '001000000000001',
    apiKey: 'test-api-key',
    timeout: options.timeout ?? TIMEOUT,
    maxRetries: options.maxRetries ?? 0,
    shareThrottle: false,
    retryWritesOnServerError: options.retryWritesOnServerError,
    fetch,
  });
}

function track(call: Promise<unknown>): { settled: boolean; outcome?: unknown } {
  const state: { settled: boolean; outcome?: unknown } = { settled: false };
  call.then(
    (value: unknown) => Object.assign(state, { settled: true, outcome: value }),
    (error: unknown) => Object.assign(state, { settled: true, outcome: error }),
  );
  return state;
}

const neverSettles = () => new Promise<Response>(() => {});
const realSetImmediate = globalThis.setImmediate;

describe('a custom fetch that ignores the abort signal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('discards a late body and keeps the timeout even if cancellation fails', async () => {
    const cancel = vi.fn().mockRejectedValue(new Error('stream closed'));
    const response = new Response(new ReadableStream<Uint8Array>({ cancel }));
    const fetch: typeof globalThis.fetch = (_url, init) =>
      new Promise((resolve) => {
        init?.signal?.addEventListener('abort', () => resolve(response));
      });
    const result = track(clientWith(fetch).me());
    await vi.advanceTimersByTimeAsync(TIMEOUT + 10);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(result.outcome).toBeInstanceOf(OktopostTimeoutError);
  });

  it.each([429, 503])(
    'ignores HTTP %i arriving after timeout when deciding whether to retry',
    async (status) => {
      const fetch = vi.fn<typeof globalThis.fetch>(
        (_url, init) =>
          new Promise<Response>((resolve) => {
            init?.signal?.addEventListener('abort', () =>
              resolve(
                Response.json({ Result: false }, { status, headers: { 'Retry-After': '0' } }),
              ),
            );
          }),
      );
      const result = track(
        clientWith(fetch, { maxRetries: 1, retryWritesOnServerError: true }).publishing.tags.create(
          { tag: 'Launch' },
        ),
      );
      const get = track(clientWith(fetch, { maxRetries: 1 }).me());
      await vi.advanceTimersByTimeAsync(2 * TIMEOUT + LONGEST_FIRST_BACKOFF_MS + 100);
      expect(result.outcome).toBeInstanceOf(OktopostTimeoutError);
      expect(get.outcome).toBeInstanceOf(OktopostTimeoutError);
      expect(fetch.mock.calls.map(([, init]) => init?.method).sort()).toEqual([
        'GET',
        'GET',
        'POST',
      ]);
    },
  );

  it.each(['headers', 'body'])(
    'rejects a success returned during abort at the %s',
    async (stage) => {
      const caller = new AbortController();
      const fetch: typeof globalThis.fetch = async (_input, init) => {
        const success = { Result: true, User: {}, Account: {} };
        const aborted = new Promise<void>((resolve) => {
          init?.signal?.addEventListener('abort', () => resolve(), { once: true });
        });
        if (stage === 'headers') {
          await aborted;
          return Response.json(success);
        }
        const response = Response.json(success);
        vi.spyOn(response, 'text').mockImplementation(async () => {
          await aborted;
          return JSON.stringify(success);
        });
        return response;
      };
      const timed = track(clientWith(fetch).me());
      const cancelled = track(clientWith(fetch).me({ signal: caller.signal }));
      await vi.advanceTimersByTimeAsync(1);
      caller.abort();
      await vi.advanceTimersByTimeAsync(TIMEOUT + 10);
      expect(timed.outcome).toBeInstanceOf(OktopostTimeoutError);
      expect(cancelled.outcome).toBeInstanceOf(OktopostAbortError);
    },
  );

  it.each([
    [
      'answers only after the timeout',
      () =>
        new Promise<Response>((resolve) => {
          setTimeout(() => resolve(Response.json({ Result: true, User: {}, Account: {} })), 60_000);
        }),
    ],
    ['never settles', neverSettles],
  ])('rejects at its timeout when the fetch %s', async (_case, answer) => {
    const call = track(clientWith(vi.fn<typeof globalThis.fetch>(answer)).me());

    await vi.advanceTimersByTimeAsync(TIMEOUT - 1);
    expect(call.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(10);

    expect(call.settled).toBe(true);
    expect(call.outcome).toBeInstanceOf(OktopostTimeoutError);
    expect(call.outcome).toMatchObject({
      message: 'Request to GET /me timed out after 1000ms',
      statusCode: undefined,
      cause: expect.objectContaining({ name: 'AbortError' }),
    });
  });

  it.each([
    [200, OktopostTimeoutError, {}],
    [429, OktopostRateLimitError, { retryAfter: 120 }],
  ])('ends a %i whose body never arrives at the timeout', async (status, ErrorClass, expected) => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () =>
        new Response(new ReadableStream<Uint8Array>(), {
          status,
          headers: { 'X-Trace-ID': TRACE_ID, 'Retry-After': '120' },
        }),
    );
    const call = track(clientWith(fetch).me());

    await vi.advanceTimersByTimeAsync(TIMEOUT - 1);
    expect(call.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(10);

    expect(call.settled).toBe(true);
    expect(call.outcome).toBeInstanceOf(ErrorClass);
    expect(call.outcome).toMatchObject({ statusCode: status, requestId: TRACE_ID, ...expected });
  });

  it('rejects at its timeout when the headers arrive just after the abort and the body never does', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      (_input, init) =>
        new Promise<Response>((resolve) => {
          init?.signal?.addEventListener('abort', () => {
            setImmediate(() =>
              resolve(new Response(new ReadableStream<Uint8Array>(), { status: 200 })),
            );
          });
        }),
    );
    const call = track(clientWith(fetch).me());

    await vi.advanceTimersByTimeAsync(TIMEOUT - 1);
    expect(call.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(10);

    expect(call.settled).toBe(true);
    expect(call.outcome).toBeInstanceOf(OktopostTimeoutError);
    expect(call.outcome).toMatchObject({ statusCode: undefined });
  });

  it.each([
    ['resends a GET', (client: Oktopost) => client.me(), 2],
    [
      'does not resend a POST',
      (client: Oktopost) => client.publishing.tags.create({ tag: 'Launch' }),
      1,
    ],
  ])('%s that timed out before the headers', async (_case, call, sends) => {
    const fetch = vi.fn<typeof globalThis.fetch>(neverSettles);
    const outcome = track(call(clientWith(fetch, { maxRetries: 1 })));

    await vi.advanceTimersByTimeAsync(2 * (TIMEOUT + 10) + LONGEST_FIRST_BACKOFF_MS);

    expect(outcome.outcome).toBeInstanceOf(OktopostTimeoutError);
    expect(fetch).toHaveBeenCalledTimes(sends);
  });
});

describe('a fetch the client gave up on at its timeout', () => {
  const FAILS_AFTER_MS = 60;

  it.each([
    [
      'its fetch',
      () =>
        new Promise<Response>((_resolve, reject) => {
          setTimeout(() => reject(new TypeError('fetch failed')), FAILS_AFTER_MS);
        }),
    ],
    [
      'its body read',
      async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              setTimeout(() => controller.error(new Error('socket hang up')), FAILS_AFTER_MS);
            },
          }),
        ),
    ],
  ])('leaves no unhandled rejection when %s fails later', async (_case, answer) => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    vi.useFakeTimers();
    let error: unknown;
    try {
      const call = clientWith(vi.fn<typeof globalThis.fetch>(answer), { timeout: 20 })
        .me()
        .catch((e: unknown) => e);
      await vi.runAllTimersAsync();
      error = await call;
      await new Promise((resolve) => realSetImmediate(resolve));
    } finally {
      vi.useRealTimers();
      process.off('unhandledRejection', unhandled);
    }

    expect(error).toBeInstanceOf(OktopostTimeoutError);
    expect(unhandled).not.toHaveBeenCalled();
  });
});

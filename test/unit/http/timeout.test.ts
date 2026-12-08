import { Oktopost } from '../../../src/client.js';
import { OktopostRateLimitError, OktopostTimeoutError } from '../../../src/http/errors.js';

const TRACE_ID = 'r7Kq2xPa';
const TIMEOUT = 1_000;
const LONGEST_FIRST_BACKOFF_MS = 2_000;

function clientWith(
  fetch: typeof globalThis.fetch,
  options: { timeout?: number; maxRetries?: number } = {},
) {
  return new Oktopost({
    accountId: '001000000000001',
    apiKey: 'test-api-key',
    timeout: options.timeout ?? TIMEOUT,
    maxRetries: options.maxRetries ?? 0,
    shareThrottle: false,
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
    expect(call.outcome).toMatchObject({ statusCode: 200 });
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

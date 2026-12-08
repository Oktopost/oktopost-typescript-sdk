import { getEventListeners, setMaxListeners } from 'node:events';
import { Oktopost, type OktopostConfig } from '../../../src/client.js';
import {
  OktopostAbortError,
  OktopostConfigError,
  OktopostTimeoutError,
} from '../../../src/http/errors.js';

const TRACE_ID = 'r7Kq2xPa';
const FIRST_BACKOFF_MS = 1_000;
const THROTTLE_SPACING_MS = 20;

// MeController::indexAction (api/modules/v2/controllers/MeController.php:7-18) through json().
const USER_AND_ACCOUNT = {
  User: {
    Id: '00A000000000001',
    Name: 'Ann Lee',
    Email: 'ann@example.com',
    LastLogin: '2026-12-01 09:30:00',
  },
  Account: { Id: '001000000000001', Name: 'Example Inc' },
};
const ME = { Result: true, ...USER_AND_ACCOUNT };

// ErrorController (api/modules/default/controllers/ErrorController.php:24-25,40-43) answers an
// uncaught exception with a 500 and the errors added so far.
function serverError(): Response {
  return new Response(JSON.stringify({ Result: false, Errors: [] }), {
    status: 500,
    headers: { 'X-Trace-ID': TRACE_ID },
  });
}

// The account block of OktoRestController::init (OktoRestController.php:410-419) answers plain
// text. origin/master sends no Retry-After yet; the header here is the one the client waits on.
function accountBlocked(retryAfter: string): Response {
  return new Response('Too Many Requests', {
    status: 429,
    headers: { 'Retry-After': retryAfter, 'X-Trace-ID': TRACE_ID },
  });
}

// CampaignController::indexAction answers through JsonResponse::query()
// (api/modules/v2/controllers/CampaignController.php:105, library/Oktopost/Web/JsonResponse.php:240-256).
const CAMPAIGN_PAGE = { Result: true, Items: [{ Id: 'cmp1' }, { Id: 'cmp2' }], Total: 250 };

function clientWith(fetch: typeof globalThis.fetch, config: Partial<OktopostConfig> = {}) {
  return new Oktopost({
    accountId: '001000000000001',
    apiKey: 'test-api-key',
    maxRetries: 0,
    shareThrottle: false,
    ...config,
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

const honorsTheSignal: typeof globalThis.fetch = (_input, init) =>
  new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('a call whose signal aborts', () => {
  const reason = new Error('workflow cancelled');

  it('rejects before anything is sent when the signal has already aborted', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const onRequest = vi.fn();
    const client = clientWith(fetch, { onRequest });

    const error = await client.publishing.tags
      .create({ tag: 'Launch' }, { signal: AbortSignal.abort(reason) })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostAbortError);
    expect(error).not.toBeInstanceOf(OktopostTimeoutError);
    expect(error).toMatchObject({
      name: 'OktopostAbortError',
      message: 'Request to POST /tag was aborted',
      cause: reason,
      statusCode: undefined,
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(onRequest).not.toHaveBeenCalled();
  });

  it('sends nothing when onRequest aborts the signal', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const controller = new AbortController();
    const client = clientWith(fetch, { onRequest: () => controller.abort(reason) });

    const error = await client.me({ signal: controller.signal }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostAbortError);
    expect(error).toMatchObject({ cause: reason });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('leaves the throttle queue without taking a slot when it aborts there', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json(ME));
    const onRequest = vi.fn();
    const client = clientWith(fetch, { onRequest });
    const controller = new AbortController();

    const first = track(client.me());
    const queued = track(client.me({ signal: controller.signal }));
    const next = track(client.me());
    await vi.advanceTimersByTimeAsync(5);
    controller.abort(reason);
    await vi.advanceTimersByTimeAsync(0);

    expect(queued.outcome).toBeInstanceOf(OktopostAbortError);
    expect(queued.outcome).toMatchObject({
      message: 'Request to GET /me was aborted',
      cause: reason,
    });
    await vi.advanceTimersByTimeAsync(THROTTLE_SPACING_MS - 6);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(onRequest).toHaveBeenCalledTimes(2);
    expect([first.outcome, next.outcome]).toEqual([USER_AND_ACCOUNT, USER_AND_ACCOUNT]);
  });

  it('leaves no throttle timer behind once the last queued call aborts, and keeps the spacing', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json(ME));
    const client = clientWith(fetch);
    const controller = new AbortController();

    const first = track(client.me());
    const queued = track(client.me({ signal: controller.signal }));
    await vi.advanceTimersByTimeAsync(5);
    controller.abort(reason);
    await vi.advanceTimersByTimeAsync(0);

    expect(first.outcome).toEqual(USER_AND_ACCOUNT);
    expect(queued.outcome).toBeInstanceOf(OktopostAbortError);
    expect(vi.getTimerCount()).toBe(0);

    const next = track(client.me());
    await vi.advanceTimersByTimeAsync(THROTTLE_SPACING_MS - 6);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(next.outcome).toEqual(USER_AND_ACCOUNT);
  });

  it.each([
    ['honors the signal', honorsTheSignal],
    ['ignores the signal', neverSettles],
  ])(
    'stops the request in flight, and does not send a GET again, when its fetch %s',
    async (_case, answer) => {
      const fetch = vi.fn<typeof globalThis.fetch>(answer);
      const client = clientWith(fetch, { maxRetries: 3 });
      const controller = new AbortController();

      const call = track(client.me({ signal: controller.signal }));
      await vi.advanceTimersByTimeAsync(100);
      expect(call.settled).toBe(false);
      controller.abort(reason);
      await vi.advanceTimersByTimeAsync(1);

      expect(call.outcome).toBeInstanceOf(OktopostAbortError);
      expect(call.outcome).toMatchObject({ cause: reason, statusCode: undefined });
      expect(fetch.mock.calls[0][1]?.signal?.reason).toBe(reason);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );

  it.each([200, 429])('stops the body read of a %i', async (status) => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () =>
        new Response(new ReadableStream<Uint8Array>(), {
          status,
          headers: { 'X-Trace-ID': TRACE_ID, 'Retry-After': '1' },
        }),
    );
    const onResponse = vi.fn();
    const client = clientWith(fetch, { maxRetries: 3, onResponse });
    const controller = new AbortController();

    const call = track(client.me({ signal: controller.signal }));
    await vi.advanceTimersByTimeAsync(100);
    controller.abort(reason);
    await vi.advanceTimersByTimeAsync(1);

    expect(call.outcome).toBeInstanceOf(OktopostAbortError);
    expect(call.outcome).toMatchObject({ statusCode: status, requestId: TRACE_ID, cause: reason });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(onResponse).not.toHaveBeenCalled();
  });

  it('stops the wait before a GET is sent again after a 5xx', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(serverError())
      .mockResolvedValue(Response.json(ME));
    const client = clientWith(fetch, { maxRetries: 3 });
    const controller = new AbortController();

    const call = track(client.me({ signal: controller.signal }));
    await vi.advanceTimersByTimeAsync(FIRST_BACKOFF_MS / 2);
    expect(call.settled).toBe(false);
    controller.abort(reason);
    await vi.advanceTimersByTimeAsync(0);

    expect(call.outcome).toBeInstanceOf(OktopostAbortError);
    expect(call.outcome).toMatchObject({
      message: 'Request to GET /me was aborted',
      cause: reason,
    });
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('stops the Retry-After wait of a rate-limited call', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(accountBlocked('30'))
      .mockResolvedValue(Response.json(ME));
    const client = clientWith(fetch, { maxRetries: 3 });
    const controller = new AbortController();

    const call = track(client.me({ signal: controller.signal }));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(call.settled).toBe(false);
    controller.abort(reason);
    await vi.advanceTimersByTimeAsync(0);

    expect(call.outcome).toBeInstanceOf(OktopostAbortError);
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 5xx', serverError],
    ['a 429 with Retry-After 30', () => accountBlocked('30')],
  ])('does not wait before a retry once it aborts in onResponse of %s', async (_case, answer) => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(answer())
      .mockResolvedValue(Response.json(ME));
    const controller = new AbortController();
    const client = clientWith(fetch, { maxRetries: 3, onResponse: () => controller.abort(reason) });

    const call = track(client.me({ signal: controller.signal }));
    await vi.advanceTimersByTimeAsync(1);

    expect(call.outcome).toBeInstanceOf(OktopostAbortError);
    expect(call.outcome).toMatchObject({ cause: reason });
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('ends a listAll before its next page once the signal aborts', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json(CAMPAIGN_PAGE));
    const client = clientWith(fetch);
    const controller = new AbortController();
    const seen: string[] = [];

    const error = await (async () => {
      for await (const campaign of client.publishing.campaigns.listAll(undefined, {
        signal: controller.signal,
      })) {
        seen.push(campaign.Id);
        controller.abort(reason);
      }
    })().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostAbortError);
    expect(error).toMatchObject({ message: 'Request to GET /campaign was aborted', cause: reason });
    expect(seen).toEqual(['cmp1', 'cmp2']);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('leaves no listener on a long-lived signal after many calls', async () => {
    const warnings = vi.fn();
    process.on('warning', warnings);
    const signal = new AbortController().signal;
    setMaxListeners(10, signal);
    const answers = [
      () => [Response.json(ME)],
      () => [serverError(), Response.json(ME)],
      () => [accountBlocked('1'), Response.json(ME)],
    ];
    const replies = Array.from({ length: 30 }, (_, i) => answers[i % answers.length]()).flat();
    const fetch = vi.fn<typeof globalThis.fetch>(async () => replies.shift() as Response);
    const client = clientWith(fetch, { maxRetries: 1 });
    const results: unknown[] = [];

    try {
      const calls = (async () => {
        for (let i = 0; i < 30; i++) {
          results.push(await client.me({ signal }));
        }
      })();
      await vi.advanceTimersByTimeAsync(120_000);
      await calls;
      await new Promise(process.nextTick);
    } finally {
      process.off('warning', warnings);
    }

    expect(results).toHaveLength(30);
    expect(fetch).toHaveBeenCalledTimes(50);
    expect(getEventListeners(signal, 'abort')).toEqual([]);
    expect(warnings).not.toHaveBeenCalled();
  });
});

describe('a per-call timeout', () => {
  it.each([
    ['shorter', 30_000, 1_000],
    ['longer', 1_000, 5_000],
  ])(
    'replaces a %s client timeout for each attempt of the call',
    async (_case, clientTimeout, callTimeout) => {
      vi.spyOn(Math, 'random').mockReturnValue(0);
      const fetch = vi.fn<typeof globalThis.fetch>(neverSettles);
      const client = clientWith(fetch, { timeout: clientTimeout, maxRetries: 1 });

      const call = track(client.me({ timeout: callTimeout }));
      await vi.advanceTimersByTimeAsync(2 * callTimeout + FIRST_BACKOFF_MS - 1);
      expect(call.settled).toBe(false);
      expect(fetch).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(10);

      expect(call.outcome).toBeInstanceOf(OktopostTimeoutError);
      expect(call.outcome).toMatchObject({
        message: `Request to GET /me timed out after ${callTimeout}ms`,
      });
    },
  );

  it('applies to every page of a listAll', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(Response.json(CAMPAIGN_PAGE))
      .mockImplementation(neverSettles);
    const client = clientWith(fetch);

    const seen: string[] = [];
    const call = track(
      (async () => {
        for await (const campaign of client.publishing.campaigns.listAll(undefined, {
          timeout: 50,
        })) {
          seen.push(campaign.Id);
        }
      })(),
    );
    await vi.advanceTimersByTimeAsync(THROTTLE_SPACING_MS + 60);

    expect(seen).toEqual(['cmp1', 'cmp2']);
    expect(call.outcome).toBeInstanceOf(OktopostTimeoutError);
    expect(call.outcome).toMatchObject({
      message: 'Request to GET /campaign timed out after 50ms',
    });
  });

  it('accepts null as not set, keeping the client timeout', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(neverSettles);
    const client = clientWith(fetch, { timeout: 1_000 });

    const call = track(client.me({ timeout: null as unknown as number }));
    await vi.advanceTimersByTimeAsync(1_010);

    expect(call.outcome).toMatchObject({ message: 'Request to GET /me timed out after 1000ms' });
  });

  it.each([
    [0, '0'],
    [-1, '-1'],
    [NaN, 'NaN'],
    [Infinity, 'Infinity'],
    [2_147_483_648, '2147483648'],
    ['1000', '"1000"'],
  ])('rejects %s before anything is sent', async (timeout, shown) => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const onRequest = vi.fn();
    const client = clientWith(fetch, { onRequest });

    const error = await client.publishing.tags
      .delete('00T000000000001', { timeout: timeout as number })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostConfigError);
    expect(error).toMatchObject({
      message: `timeout of DELETE /tag/00T000000000001 must be a number of milliseconds from 1 to 2147483647, got ${shown}`,
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(onRequest).not.toHaveBeenCalled();
  });
});

it('rejects a signal that is not an AbortSignal before anything is sent', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  const client = clientWith(fetch);

  const error = await client
    .me({ signal: new AbortController() as unknown as AbortSignal })
    .catch((e: unknown) => e);

  expect(error).toBeInstanceOf(OktopostConfigError);
  expect(error).toMatchObject({
    message: 'signal of GET /me must be an AbortSignal, got an instance of AbortController',
  });
  expect(fetch).not.toHaveBeenCalled();
});

it.each([
  [50, '50'],
  ['fast', '"fast"'],
  [true, 'true'],
])(
  'rejects options that are not an object, such as %s, before anything is sent',
  async (options, shown) => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const client = clientWith(fetch);
    const http = client.getHttpClient();

    const errors = await Promise.all([
      client.me(options as never).catch((e: unknown) => e),
      http.request('GET', '/me', options as never).catch((e: unknown) => e),
    ]);

    for (const error of errors) {
      expect(error).toBeInstanceOf(OktopostConfigError);
      expect(error).toMatchObject({
        message: `options of GET /me must be an object, got ${shown}`,
      });
    }
    expect(fetch).not.toHaveBeenCalled();
  },
);

it('takes null options as not set', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json(ME));

  await expect(clientWith(fetch).me(null as never)).resolves.toEqual(USER_AND_ACCOUNT);
  await expect(
    clientWith(fetch)
      .getHttpClient()
      .request('GET', '/me', null as never),
  ).resolves.toEqual(ME);
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OktopostApiError, OktopostRateLimitError } from '../../../src/http/errors.js';
import type { Oktopost } from '../../../src/client.js';
import { createFakeApi } from '../../helpers/fake-api.js';

const TRACE_ID = 'r7Kq2xPa';

// ErrorController (api/modules/default/controllers/ErrorController.php:24-25,40-43) answers an
// exception thrown after the action saved its write, such as PostController::postAction after
// savePostWithFirstComment (PostController.php:847-855), with a 500 and the errors added so far.
function serverError(): Response {
  return new Response(JSON.stringify({ Result: false, Errors: [] }), {
    status: 500,
    headers: { 'X-Trace-ID': TRACE_ID },
  });
}

// The account block of OktoRestController::init (origin/master OktoRestController.php:410-419)
// answers plain text after basicInit, so with X-Trace-ID. origin/master sends no Retry-After yet;
// the header here is the one the client waits on.
function accountBlocked(retryAfter: string): Response {
  return new Response('Too Many Requests', {
    status: 429,
    headers: { 'Retry-After': retryAfter, 'X-Trace-ID': TRACE_ID },
  });
}

// OktoRestController::validateApiLimit (OktoRestController.php:180-192), run from init() before the
// action, answers the plan limit 400 through JsonResponse::fail() (JsonResponse.php:68-74,175-185).
// origin/master sends no Retry-After; the header here is the one the client waits on.
function planLimit(retryAfter: string, status = 400): Response {
  const body = {
    Result: false,
    Errors: { API: { RateLimit: 'Rate limit exceeded' } },
    Codes: { API: { RateLimit: -1 } },
  };
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Retry-After': retryAfter, 'X-Trace-ID': TRACE_ID },
  });
}

// undici rejects with TypeError('fetch failed') and puts the system error on its cause.
function fetchFailed(code: string): TypeError {
  return new TypeError('fetch failed', {
    cause: Object.assign(new Error(`connect ${code} 203.0.113.10:443`), { code }),
  });
}

async function settled(call: Promise<unknown>): Promise<unknown> {
  const outcome = call.then(
    (value) => value,
    (error: unknown) => error,
  );
  await vi.advanceTimersByTimeAsync(10_000);
  return outcome;
}

const writes: Array<[string, (client: Oktopost) => Promise<unknown>]> = [
  [
    'POST',
    (client) =>
      client.publishing.posts.create({
        messageId: '005000000000001',
        credentialIds: '003000000000001',
      }),
  ],
  [
    'PUT',
    (client) =>
      client.publishing.calendar.customEvents.update({ id: '0ce000000000001', title: 'Launch' }),
  ],
  ['DELETE', (client) => client.publishing.tags.delete('0AF000000000001')],
];

describe('resending a request', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(writes)('does not resend a %s after a 5xx by default', async (method, call) => {
    const api = createFakeApi([serverError(), { Result: true }], { maxRetries: 2 });

    const error = await settled(call(api.client));

    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({ statusCode: 500, requestId: TRACE_ID });
    expect(api.requests.map((request) => request.method)).toEqual([method]);
  });

  it('resends a write after a 5xx when the client allows it', async () => {
    // TagController::deleteAction (TagController.php:114-119) answers success().
    const api = createFakeApi([serverError(), { Result: true }], {
      maxRetries: 2,
      retryWritesOnServerError: true,
    });

    await expect(
      settled(api.client.publishing.tags.delete('0AF000000000001')),
    ).resolves.toBeUndefined();
    expect(api.requests.map((request) => request.method)).toEqual(['DELETE', 'DELETE']);
  });

  it('resends a GET after a 5xx', async () => {
    // JsonResponse::query (library/Oktopost/Web/JsonResponse.php:240-255).
    const api = createFakeApi([serverError(), { Result: true, Items: [], Total: 0 }], {
      maxRetries: 2,
    });

    await expect(settled(api.client.publishing.tags.list())).resolves.toEqual({
      Items: [],
      Total: 0,
    });
    expect(api.requests).toHaveLength(2);
  });

  it('resends a write whose connection was never opened', async () => {
    // LeadLinkReplaceController::postAction (LeadLinkReplaceController.php:64) answers success().
    const api = createFakeApi([fetchFailed('ECONNREFUSED'), { Result: true }], { maxRetries: 2 });

    const result = await settled(
      api.client.leads.links.replace({
        integrationId: '014000000000001',
        linkedRecordId: '00Q5e00000AbCdE',
        newLinkedRecordId: '00Q5e00000FgHiJ',
      }),
    );

    expect(result).toBeUndefined();
    expect(api.requests.map((request) => request.method)).toEqual(['POST', 'POST']);
  });

  it('does not resend a write whose connection dropped after it opened', async () => {
    const api = createFakeApi([fetchFailed('UND_ERR_SOCKET'), { Result: true }], {
      maxRetries: 2,
    });

    const error = await settled(api.client.publishing.tags.delete('0AF000000000001'));

    expect(error).toMatchObject({ name: 'OktopostConnectionError', code: 'UND_ERR_SOCKET' });
    expect(api.requests).toHaveLength(1);
  });

  it('resends a write after a 429 with Retry-After, without the 5xx option', async () => {
    const api = createFakeApi([accountBlocked('2'), { Result: true }], { maxRetries: 1 });

    const call = api.client.publishing.tags.delete('0AF000000000001');
    await vi.advanceTimersByTimeAsync(1_999);
    expect(api.requests).toHaveLength(1);

    await expect(settled(call)).resolves.toBeUndefined();
    expect(api.requests).toHaveLength(2);
  });

  it('resends a write at once after a 429 with Retry-After: 0', async () => {
    const api = createFakeApi([accountBlocked('0'), { Result: true }], { maxRetries: 1 });

    await expect(
      settled(api.client.publishing.tags.delete('0AF000000000001')),
    ).resolves.toBeUndefined();
    expect(api.requests.map((request) => request.method)).toEqual(['DELETE', 'DELETE']);
  });

  it('gives up a write the API keeps answering with a 429, once it was resent maxRetries times', async () => {
    const attempts: number[] = [];
    const blocked = Array.from({ length: 10 }, () => accountBlocked('1'));
    const api = createFakeApi(blocked, {
      maxRetries: 3,
      onRequest: ({ attempt }) => attempts.push(attempt),
    });

    const error = await settled(api.client.publishing.tags.delete('0AF000000000001'));

    expect(error).toBeInstanceOf(OktopostRateLimitError);
    expect(error).toMatchObject({ statusCode: 429, retryAfter: 1, requestId: TRACE_ID });
    expect(api.requests.map((request) => request.method)).toEqual(Array(4).fill('DELETE'));
    expect(attempts).toEqual([1, 2, 3, 4]);
  });

  it('resends a write after a 400 carrying the plan limit, once its Retry-After has passed', async () => {
    const api = createFakeApi([planLimit('2'), { Result: true }], { maxRetries: 1 });

    const call = api.client.publishing.tags.delete('0AF000000000001');
    await vi.advanceTimersByTimeAsync(1_999);
    expect(api.requests).toHaveLength(1);

    await expect(settled(call)).resolves.toBeUndefined();
    expect(api.requests.map((request) => request.method)).toEqual(['DELETE', 'DELETE']);
  });

  it.each(writes)(
    'does not resend a %s after a 5xx whose body carries the plan limit and a Retry-After',
    async (method, call) => {
      const api = createFakeApi([planLimit('1', 500), { Result: true }], { maxRetries: 2 });

      const error = await settled(call(api.client));

      expect(error).toBeInstanceOf(OktopostApiError);
      expect(error).not.toBeInstanceOf(OktopostRateLimitError);
      expect(error).toMatchObject({ statusCode: 500, requestId: TRACE_ID });
      expect(api.requests.map((request) => request.method)).toEqual([method]);
    },
  );

  it('does not resend a write after a redirect whose body carries the plan limit and a Retry-After', async () => {
    const api = createFakeApi([planLimit('1', 307), { Result: true }], { maxRetries: 2 });

    const error = await settled(api.client.publishing.tags.delete('0AF000000000001'));

    expect(error).toMatchObject({ name: 'OktopostApiError', statusCode: 307 });
    expect(api.requests).toHaveLength(1);
  });

  it('throws the plan limit at once when its Retry-After exceeds maxRateLimitWaitMs', async () => {
    const api = createFakeApi([planLimit('61'), { Result: true }], { maxRetries: 1 });

    const error = await settled(api.client.publishing.tags.delete('0AF000000000001'));

    expect(error).toBeInstanceOf(OktopostRateLimitError);
    expect(error).toMatchObject({ statusCode: 400, limit: 'plan', retryAfter: 61 });
    expect(api.requests).toHaveLength(1);
  });

  it('throws a 429 whose Retry-After is beyond the timer limit, with no cap on the wait', async () => {
    const api = createFakeApi([accountBlocked('2147484'), { Result: true }], {
      maxRetries: 1,
      maxRateLimitWaitMs: Infinity,
    });

    const error = await settled(api.client.publishing.tags.delete('0AF000000000001'));

    expect(error).toBeInstanceOf(OktopostRateLimitError);
    expect(error).toMatchObject({ retryAfter: 2_147_484 });
    expect(api.requests).toHaveLength(1);
  });
});

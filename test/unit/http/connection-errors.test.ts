import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Oktopost } from '../../../src/client.js';
import {
  OktopostConfigError,
  OktopostConnectionError,
  OktopostError,
} from '../../../src/http/errors.js';
import { createFakeApi } from '../../helpers/fake-api.js';
import { onRealTime } from '../../helpers/fake-clock.js';

afterEach(() => {
  vi.useRealTimers();
});

async function closedPort(): Promise<number> {
  const server = createServer();
  await once(server.listen(0, '127.0.0.1'), 'listening');
  const { port } = server.address() as AddressInfo;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

describe('a request that got no response', () => {
  it('throws OktopostConnectionError with the code undici puts on the cause', async () => {
    const thrown = new TypeError('fetch failed', {
      cause: Object.assign(new Error('getaddrinfo ENOTFOUND api.oktopost.com'), {
        code: 'ENOTFOUND',
      }),
    });
    const api = createFakeApi([thrown]);

    const error = await api.client.me().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostConnectionError);
    expect(error).toBeInstanceOf(OktopostError);
    expect(error).toMatchObject({
      message: 'Request to GET /me got no response: fetch failed (ENOTFOUND)',
      code: 'ENOTFOUND',
      cause: thrown,
      statusCode: undefined,
      requestId: undefined,
    });
  });

  it('leaves the code out of the message when the cause has none', async () => {
    const api = createFakeApi([new TypeError('fetch failed')]);

    const error = await api.client.me().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostConnectionError);
    expect(error).toMatchObject({
      message: 'Request to GET /me got no response: fetch failed',
      code: undefined,
    });
  });

  const withCause = (code: string) =>
    new TypeError('fetch failed', { cause: Object.assign(new Error(code), { code }) });

  it.each([
    ['ECONNREFUSED', withCause('ECONNREFUSED'), true],
    ['ENOTFOUND', withCause('ENOTFOUND'), true],
    ['EAI_AGAIN', withCause('EAI_AGAIN'), true],
    ['UND_ERR_CONNECT_TIMEOUT', withCause('UND_ERR_CONNECT_TIMEOUT'), true],
    [
      'ECONNREFUSED on the error itself',
      Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }),
      true,
    ],
    ['ECONNRESET', withCause('ECONNRESET'), false],
    ['UND_ERR_SOCKET', withCause('UND_ERR_SOCKET'), false],
    ['a code the SDK does not know', withCause('ERR_PROXY_TUNNEL'), false],
    ['no code', new TypeError('fetch failed'), false],
  ])(
    'after %s, requestNotSent says whether the write left, and only one that did not is resent',
    async (_cause, thrown, requestNotSent) => {
      vi.useFakeTimers();
      const api = createFakeApi([thrown, thrown], { maxRetries: 1 });

      const outcome = api.client.publishing.tags.delete('0AF000000000001').catch((e: unknown) => e);
      await vi.advanceTimersByTimeAsync(10_000);

      expect(await outcome).toMatchObject({ name: 'OktopostConnectionError', requestNotSent });
      expect(api.requests).toHaveLength(requestNotSent ? 2 : 1);
    },
  );

  it('resends a POST once the real fetch finds the port closed', async () => {
    const port = await closedPort();
    let refused = 0;
    const fetch = vi.fn<typeof globalThis.fetch>((input, init) =>
      globalThis.fetch(input, init).catch((error: unknown) => {
        refused++;
        throw error;
      }),
    );
    const client = new Oktopost({
      accountId: '001000000000001',
      apiKey: 'test-api-key',
      baseUrl: `http://127.0.0.1:${port}/v2`,
      maxRetries: 1,
      shareThrottle: false,
      fetch,
    });
    vi.useFakeTimers();

    const outcome = client.leads.links
      .replace({
        integrationId: '014000000000001',
        linkedRecordId: '00Q5e00000AbCdE',
        newLinkedRecordId: '00Q5e00000FgHiJ',
      })
      .catch((e: unknown) => e);
    await onRealTime(() => refused === 1);
    while (fetch.mock.calls.length < 2) {
      await vi.advanceTimersToNextTimerAsync();
    }
    await onRealTime(() => refused === 2);
    const error = await outcome;

    expect(error).toBeInstanceOf(OktopostConnectionError);
    expect(error).toMatchObject({ code: 'ECONNREFUSED', requestNotSent: true });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls.map(([, init]) => init?.method)).toEqual(['POST', 'POST']);
  });
});

describe('a fetch that resolves to something other than a Response', () => {
  const clientWith = (answer: unknown) => {
    const fetch = vi.fn(async () => answer as Response);
    const client = new Oktopost({
      accountId: '001000000000001',
      apiKey: 'test-api-key',
      maxRetries: 1,
      shareThrottle: false,
      fetch,
    });
    return { client, fetch };
  };

  it.each<[label: string, answer: unknown, got: string]>([
    ['undefined, as an unconfigured mock does', undefined, 'undefined'],
    ['null', null, 'null'],
    ['a stub without text()', { ok: true, status: 200, json: async () => ({}) }, 'an object'],
    ['a stub without a status', { ok: true, text: async () => '{}' }, 'an object'],
    [
      'a stub whose text() resolves to the parsed JSON',
      { status: 200, text: async () => ({ Result: true }) },
      'one whose text() resolves to an object',
    ],
    [
      'a 404 stub whose text() resolves to undefined',
      { status: 404, text: async () => undefined },
      'one whose text() resolves to undefined',
    ],
  ])('throws OktopostConfigError after one send for %s', async (_case, answer, got) => {
    const { client, fetch } = clientWith(answer);

    const error = await client.me().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostConfigError);
    expect(error).toMatchObject({
      message: `The fetch that sent GET /me must resolve to a Response, with a numeric status and a text() method, got ${got}`,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('accepts a stub with only a status and text()', async () => {
    const { client } = clientWith({ status: 200, text: async () => '{"Result":true}' });

    await expect(client.publishing.tags.delete('0AF000000000001')).resolves.toBeUndefined();
  });
});

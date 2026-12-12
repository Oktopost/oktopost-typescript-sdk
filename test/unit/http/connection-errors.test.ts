import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Oktopost } from '../../../src/client.js';
import { OktopostConnectionError, OktopostError } from '../../../src/http/errors.js';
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
    expect(error).toMatchObject({ code: 'ECONNREFUSED' });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls.map(([, init]) => init?.method)).toEqual(['POST', 'POST']);
  });
});

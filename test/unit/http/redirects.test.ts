import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Oktopost } from '../../../src/client.js';
import { OktopostApiError, OktopostConfigError } from '../../../src/http/errors.js';
import { createFakeApi } from '../../helpers/fake-api.js';

const CAMPAIGN = { Id: '002000000000001', Name: 'Before the update' };

describe('a request answered with a redirect', () => {
  let server: Server;
  let client: Oktopost;
  let status: number;
  let received: string[];

  beforeAll(async () => {
    server = createServer((req, res) => {
      received.push(`${req.method} ${req.url}`);
      if (req.url?.startsWith('/v2/')) {
        res.writeHead(status, { Location: '/moved?token=s3cret' }).end();
      } else {
        res.end(JSON.stringify({ Result: true, Campaign: CAMPAIGN }));
      }
    });
    await once(server.listen(0, '127.0.0.1'), 'listening');
    client = new Oktopost({
      accountId: '001000000000001',
      apiKey: 'test-api-key',
      baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v2`,
      maxRetries: 1,
      shareThrottle: false,
    });
  });

  beforeEach(() => {
    received = [];
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  it.each([301, 302, 303, 307, 308])(
    'sends a POST answered with a %i once and fails it, without showing the new address',
    async (redirect) => {
      status = redirect;

      const error = await client.publishing.campaigns
        .update(CAMPAIGN.Id, { name: 'After the update' })
        .catch((e: unknown) => e);

      expect(received).toEqual([`POST /v2/campaign/${CAMPAIGN.Id}`]);
      expect(error).toBeInstanceOf(OktopostApiError);
      expect(error).toMatchObject({
        statusCode: redirect,
        message: `POST /campaign/${CAMPAIGN.Id} was answered with a redirect (status ${redirect}), which the client does not follow: check baseUrl`,
        messages: [],
      });
    },
  );

  it('sends a GET once and fails it', async () => {
    status = 302;

    const error = await client.publishing.campaigns.get(CAMPAIGN.Id).catch((e: unknown) => e);

    expect(received).toEqual([`GET /v2/campaign/${CAMPAIGN.Id}`]);
    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({ statusCode: 302 });
  });

  it('fails a write answered with status 0, which is how a browser hides a redirect', async () => {
    const api = createFakeApi([Response.error()], { maxRetries: 1 });

    const error = await api.client.publishing.tags
      .delete('0AF000000000001')
      .catch((e: unknown) => e);

    expect(api.requests).toHaveLength(1);
    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({ statusCode: 0, messages: [] });
  });
});

describe('a fetch that follows the redirect itself', () => {
  let server: Server;
  let client: Oktopost;
  let status: number;
  let received: string[];
  let answerClosed: Promise<unknown>;

  beforeAll(async () => {
    server = createServer((req, res) => {
      received.push(`${req.method} ${req.url}`);
      if (req.url?.startsWith('/v2/')) {
        res.writeHead(302, { Location: '/moved?token=s3cret' }).end();
        return;
      }
      answerClosed = once(res, 'close');
      res.writeHead(status, { 'Retry-After': '0' });
      res.write(JSON.stringify({ Result: true, Campaign: CAMPAIGN }));
    });
    await once(server.listen(0, '127.0.0.1'), 'listening');
    client = new Oktopost({
      accountId: '001000000000001',
      apiKey: 'test-api-key',
      baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v2`,
      maxRetries: 1,
      shareThrottle: false,
      fetch: (input, init) => fetch(input, { ...init, redirect: 'follow' }),
    });
  });

  beforeEach(() => {
    received = [];
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  it.each([200, 404, 429, 500])(
    'throws OktopostConfigError after one send when the new address answers %i, and frees the connection',
    async (answered) => {
      status = answered;
      const { campaigns } = client.publishing;

      for (const [method, call] of [
        ['POST', () => campaigns.update(CAMPAIGN.Id, { name: 'After the update' })],
        ['GET', () => campaigns.get(CAMPAIGN.Id)],
      ] as const) {
        received = [];
        const error = await call().catch((e: unknown) => e);

        expect(error).toBeInstanceOf(OktopostConfigError);
        expect(error).toMatchObject({
          message: `The fetch that sent ${method} /campaign/${CAMPAIGN.Id} followed a redirect: it must pass redirect: 'manual' on. Check baseUrl as well`,
        });
        expect(received).toEqual([
          `${method} /v2/campaign/${CAMPAIGN.Id}`,
          'GET /moved?token=s3cret',
        ]);
        await answerClosed;
      }
    },
  );

  it('throws it and aborts the request when the body has no cancel(), as the Node.js stream of node-fetch', async () => {
    const redirected = {
      status: 200,
      redirected: true,
      body: Readable.from(['{}']),
      text: async () => '{}',
    };
    let signal: AbortSignal | null | undefined;
    const other = new Oktopost({
      accountId: '001000000000001',
      apiKey: 'test-api-key',
      shareThrottle: false,
      fetch: async (_, init) => {
        signal = init?.signal;
        return redirected as unknown as Response;
      },
    });

    await expect(other.me()).rejects.toBeInstanceOf(OktopostConfigError);
    expect(signal?.aborted).toBe(true);
  });
});

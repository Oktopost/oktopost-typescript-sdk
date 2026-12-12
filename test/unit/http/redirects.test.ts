import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Oktopost } from '../../../src/client.js';
import { OktopostApiError } from '../../../src/http/errors.js';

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
});

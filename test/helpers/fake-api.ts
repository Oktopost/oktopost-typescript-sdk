import { Oktopost, type OktopostConfig } from '../../src/client.js';

export interface RecordedRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string | undefined;
}

export interface FakeApi {
  client: Oktopost;
  requests: RecordedRequest[];
}

export function createFakeApi(
  replies: Array<Response | object>,
  config: Partial<OktopostConfig> = {},
): FakeApi {
  const requests: RecordedRequest[] = [];
  const pending = [...replies];

  const fetch: typeof globalThis.fetch = async (input, init) => {
    const method = init?.method ?? 'GET';
    const url = input instanceof Request ? input.url : String(input);
    requests.push({
      method,
      url,
      headers: Object.fromEntries(new Headers(init?.headers)),
      body: init?.body == null ? undefined : String(init.body),
    });

    const reply = pending.shift();
    if (reply === undefined) {
      throw new Error(`No reply left for ${method} ${url}`);
    }
    return reply instanceof Response ? reply : Response.json(reply);
  };

  const client = new Oktopost({
    accountId: '001000000000001',
    apiKey: 'test-api-key',
    maxRetries: 0,
    ...config,
    fetch,
  });

  return { client, requests };
}

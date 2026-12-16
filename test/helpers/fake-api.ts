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

/**
 * A client whose `fetch` records each request and answers with the next reply: a `Response` as
 * is, an `Error` thrown as `fetch` would throw it, any other object as a JSON 200.
 */
export function createFakeApi(
  replies: Array<Response | Error | object>,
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
    if (reply instanceof Error) {
      throw reply;
    }
    return reply instanceof Response ? reply : Response.json(reply);
  };

  const client = new Oktopost({
    accountId: '001000000000001',
    apiKey: 'test-api-key',
    maxRetries: 0,
    shareThrottle: false,
    ...config,
    fetch,
  });

  return { client, requests };
}

/** The fields of a form body, for a body that sends none of them twice. */
export function form(body: string | undefined): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(body));
}

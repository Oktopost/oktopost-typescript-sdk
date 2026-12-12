import { Oktopost } from '../../../src/client.js';
import {
  OktopostApiError,
  OktopostAuthError,
  OktopostError,
  OktopostNotFoundError,
  OktopostPermissionError,
  OktopostRateLimitError,
} from '../../../src/http/errors.js';
import type { OktopostRequestInfo, OktopostResponseInfo } from '../../../src/http/config.js';
import { version } from '../../../package.json';

const TRACE_ID = 'r7Kq2xPa';
const TAG_ID = '0AF000000000001';

// OktoRestController::basicInit sends X-Trace-ID on every response (OktoRestController.php:94).
function apiResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'X-Trace-ID': TRACE_ID },
  });
}

// Auth::validateUserAccount (common/controllers/helpers/Auth.php:74-89), answered by throwError401
// (OktoRestController.php:152-155,279-282) through JsonResponse::fail().
const NOT_SIGNED_IN = {
  Result: false,
  Errors: { Auth: { NotFound: 'Could not find user or account' } },
  Codes: { Auth: { NotFound: -1 } },
};

// TagController::getTag (api/modules/v2/controllers/TagController.php:37-51) for an unknown id:
// throwError404 (OktoRestController.php:294-301) through JsonResponse::fail().
const TAG_NOT_FOUND = {
  Result: false,
  Errors: { API: { Error: 'The page you are looking for was not found' } },
  Codes: { API: { Error: -1 } },
};

// TagController::getAction (TagController.php:72-76) through json('Tag', ...), with the fields of
// Oktopost\Objects\Tag\Tag (library/Oktopost/Objects/Tag/Tag.php:24-31).
const TAG = {
  Result: true,
  Tag: {
    Id: TAG_ID,
    Created: '2026-11-02 10:00:00',
    Modified: '2026-11-02 10:00:00',
    AccountId: '001000000000001',
    Tag: 'Launch',
    LastUsedDate: '2026-11-20 08:15:00',
  },
};

// OktoRestController::validateApiLimit (OktoRestController.php:180-192) answers the plan limit 400
// through JsonResponse::fail() (JsonResponse.php:68-74,175-185).
const PLAN_LIMIT = {
  Result: false,
  Errors: { API: { RateLimit: 'Rate limit exceeded' } },
  Codes: { API: { RateLimit: -1 } },
};

// ErrorController (api/modules/default/controllers/ErrorController.php:24-25,40-43) answers an
// uncaught exception with a 500 and the errors added so far.
const SERVER_ERROR = { Result: false, Errors: [] };

const BAD_GATEWAY_PAGE = '<html><body><h1>502 Bad Gateway</h1></body></html>';

function clientWith(replies: Array<Response | Error>, maxRetries = 0) {
  const requests: OktopostRequestInfo[] = [];
  const responses: OktopostResponseInfo[] = [];
  const fetch = vi.fn<typeof globalThis.fetch>(async () => {
    const reply = replies.shift();
    if (reply instanceof Error) throw reply;
    if (reply === undefined) throw new Error('No reply left');
    return reply;
  });
  const client = new Oktopost({
    accountId: '001000000000001',
    apiKey: 'test-api-key',
    maxRetries,
    shareThrottle: false,
    fetch,
    onRequest: (info) => requests.push(info),
    onResponse: (info) => responses.push(info),
  });
  return { client, requests, responses };
}

it('an onRequest that is not a function is refused when the client is constructed', () => {
  const construct = () =>
    new Oktopost({ accountId: '001000000000001', apiKey: 'key', onRequest: 'log' as never });

  expect(construct).toThrow(
    expect.objectContaining({
      name: 'OktopostConfigError',
      message: 'onRequest must be a function, got "log"',
    }),
  );
});

describe('onResponse', () => {
  it.each([
    ['a 401', () => apiResponse(401, NOT_SIGNED_IN), NOT_SIGNED_IN, OktopostAuthError],
    ['a 404', () => apiResponse(404, TAG_NOT_FOUND), TAG_NOT_FOUND, OktopostNotFoundError],
    [
      'a 429 with a plain-text body',
      // The account block of OktoRestController::init (OktoRestController.php:410-419).
      () => new Response('Too Many Requests', { status: 429, headers: { 'X-Trace-ID': TRACE_ID } }),
      'Too Many Requests',
      OktopostRateLimitError,
    ],
    ['the plan limit 400', () => apiResponse(400, PLAN_LIMIT), PLAN_LIMIT, OktopostRateLimitError],
    ['a 500', () => apiResponse(500, SERVER_ERROR), SERVER_ERROR, OktopostApiError],
    [
      'a gateway 502 whose body is not JSON',
      () => new Response(BAD_GATEWAY_PAGE, { status: 502 }),
      BAD_GATEWAY_PAGE,
      OktopostError,
    ],
  ])('receives %s, then the call throws as before', async (_case, reply, body, ErrorClass) => {
    const response = reply();
    const { client, responses } = clientWith([response]);

    const error = await client.publishing.tags.get(TAG_ID).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ErrorClass);
    expect(responses).toEqual([
      {
        status: response.status,
        headers: Object.fromEntries(response.headers.entries()),
        body,
        durationMs: expect.any(Number),
        attempt: 1,
      },
    ]);
  });

  it('numbers the attempts of a call, and an attempt that got no response reaches no hook', async () => {
    // undici rejects with TypeError('fetch failed') and puts the system error on its cause.
    const socketClosed = new TypeError('fetch failed', {
      cause: Object.assign(new Error('other side closed'), { code: 'UND_ERR_SOCKET' }),
    });
    const { client, requests, responses } = clientWith(
      [socketClosed, apiResponse(500, SERVER_ERROR), apiResponse(404, TAG_NOT_FOUND)],
      2,
    );
    vi.useFakeTimers();
    try {
      const call = client.publishing.tags.get(TAG_ID).catch((e: unknown) => e);
      await vi.advanceTimersByTimeAsync(10_000);

      expect(await call).toBeInstanceOf(OktopostNotFoundError);
    } finally {
      vi.useRealTimers();
    }

    expect(requests.map(({ method, url, attempt }) => ({ method, url, attempt }))).toEqual(
      [1, 2, 3].map((attempt) => ({
        method: 'GET',
        url: `https://api.oktopost.com/v2/tag/${TAG_ID}`,
        attempt,
      })),
    );
    expect(responses.map(({ status, attempt }) => ({ status, attempt }))).toEqual([
      { status: 500, attempt: 2 },
      { status: 404, attempt: 3 },
    ]);
  });

  it('reports durationMs from sending the request to its response headers', async () => {
    const encoder = new TextEncoder();
    const fetch = vi.fn<typeof globalThis.fetch>(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            const body = new ReadableStream<Uint8Array>({
              start(controller) {
                setTimeout(() => {
                  controller.enqueue(encoder.encode(JSON.stringify(TAG)));
                  controller.close();
                }, 100);
              },
            });
            resolve(new Response(body, { status: 200 }));
          }, 250);
        }),
    );
    const responses: OktopostResponseInfo[] = [];
    const client = new Oktopost({
      accountId: '001000000000001',
      apiKey: 'test-api-key',
      maxRetries: 0,
      shareThrottle: false,
      fetch,
      onResponse: (info) => responses.push(info),
    });
    vi.useFakeTimers();
    try {
      const call = client.publishing.tags.get(TAG_ID);
      await vi.advanceTimersByTimeAsync(350);

      await expect(call).resolves.toEqual(TAG.Tag);
    } finally {
      vi.useRealTimers();
    }

    expect(responses).toMatchObject([{ status: 200, durationMs: 250 }]);
  });

  it('receives a success with its attempt number', async () => {
    const { client, requests, responses } = clientWith([apiResponse(200, TAG)]);

    await expect(client.publishing.tags.get(TAG_ID)).resolves.toEqual(TAG.Tag);

    expect(requests).toMatchObject([{ attempt: 1 }]);
    expect(responses).toMatchObject([{ status: 200, body: TAG, attempt: 1 }]);
  });
});

it('an error status whose body cannot be read reaches no hook, and the call throws its status error', async () => {
  const unreadable = new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.error(new TypeError('terminated'));
      },
    }),
    { status: 404, headers: { 'X-Trace-ID': TRACE_ID } },
  );
  const { client, requests, responses } = clientWith([unreadable]);

  const error = await client.publishing.tags.get(TAG_ID).catch((e: unknown) => e);

  expect(error).toBeInstanceOf(OktopostNotFoundError);
  expect(error).toMatchObject({ statusCode: 404, requestId: TRACE_ID });
  expect(requests).toMatchObject([{ attempt: 1 }]);
  expect(responses).toEqual([]);
});

it('a 403 that onResponse rejects fails the call with OktopostHookError', async () => {
  // PostController::validatePublishingLicense (PostController.php:739-745) through throwError403.
  const license = {
    Result: false,
    Errors: { Post: { License: 'Your license does not include Publishing' } },
    Codes: { Post: { License: 30004 } },
  };
  const failure = new Error('metrics backend down');
  const client = new Oktopost({
    accountId: '001000000000001',
    apiKey: 'test-api-key',
    maxRetries: 0,
    shareThrottle: false,
    fetch: async () => apiResponse(403, license),
    onResponse: () => {
      throw failure;
    },
  });

  const error = await client.publishing.posts
    .create({ messageId: '005000000000001', credentialIds: '003000000000001' })
    .catch((e: unknown) => e);

  expect(error).not.toBeInstanceOf(OktopostPermissionError);
  expect(error).toMatchObject({ name: 'OktopostHookError', hook: 'onResponse', cause: failure });
});

describe('onResponse gets its own copy of the body', () => {
  function clientWhoseHookEdits(reply: Response, edit: (body: Record<string, unknown>) => void) {
    return new Oktopost({
      accountId: '001000000000001',
      apiKey: 'test-api-key',
      maxRetries: 0,
      shareThrottle: false,
      fetch: async () => reply,
      onResponse: (info) => edit(info.body as Record<string, unknown>),
    });
  }

  it('so editing it changes neither the result nor whether the call succeeds', async () => {
    const client = clientWhoseHookEdits(apiResponse(200, TAG), (body) => {
      body.Result = false;
      (body.Tag as Record<string, unknown>).Tag = 'edited by the hook';
    });

    await expect(client.publishing.tags.get(TAG_ID)).resolves.toEqual(TAG.Tag);
  });

  it('so a hook cannot change the error of a 400', async () => {
    // MediaController::assertValidFolder (api/modules/v2/controllers/MediaController.php:38-49)
    // adds the error and answers throwError400 (OktoRestController.php:269-277).
    const invalidFolder = {
      Result: false,
      Errors: { Media: { Folder: 'Invalid folderId' } },
      Codes: { Media: { Folder: -1 } },
    };
    const client = clientWhoseHookEdits(apiResponse(400, invalidFolder), (body) => {
      body.Result = true;
      body.Errors = { Media: { Folder: 'edited by the hook' } };
    });

    const error = await client.media.media
      .update('026000000000001', { folderId: '035000000000001' })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      message: 'Invalid folderId',
      errors: invalidFolder.Errors,
    });
  });

  it('so a hook cannot turn a 200 with Result false into a success', async () => {
    // MediaController::deleteAction (MediaController.php:166-171) answers a failed delete through
    // returnIfSuccess, which keeps the status 200 (common/controllers/helpers/JsonResponse.php:97-104).
    const failedDelete = { Result: false, Errors: [], Codes: [] };
    const client = clientWhoseHookEdits(apiResponse(200, failedDelete), (body) => {
      body.Result = true;
    });

    const error = await client.media.media.delete('026000000000001').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({ statusCode: 200, message: 'Unknown API error' });
  });
});

describe('onRequest gets its own copy of the headers', () => {
  it('so editing them changes nothing the request sends', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => apiResponse(200, TAG));
    const client = new Oktopost({
      accountId: '001000000000001',
      apiKey: 'test-api-key',
      maxRetries: 0,
      shareThrottle: false,
      fetch,
      onRequest: (info) => {
        info.headers['User-Agent'] = 'edited by the hook';
        info.headers.Authorization = 'Basic ZWRpdGVkOmJ5LXRoZS1ob29r';
        info.headers['X-Debug'] = '1';
        delete info.headers.Accept;
      },
    });

    await client.publishing.tags.get(TAG_ID);

    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(`https://api.oktopost.com/v2/tag/${TAG_ID}`);
    expect(init?.headers).toEqual({
      Accept: 'application/json',
      'User-Agent': `oktopost-node/${version}`,
      Authorization: 'Basic MDAxMDAwMDAwMDAwMDAxOnRlc3QtYXBpLWtleQ==',
    });
  });
});

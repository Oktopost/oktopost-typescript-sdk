import { describe, it, expect } from 'vitest';
import {
  OktopostApiError,
  OktopostAuthError,
  OktopostError,
  OktopostNotFoundError,
  OktopostPermissionError,
  OktopostRateLimitError,
} from '../../../src/http/errors.js';
import { createFakeApi } from '../../helpers/fake-api.js';

const TRACE_ID = 'r7Kq2xPa';

function apiResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'X-Trace-ID': TRACE_ID },
  });
}

async function failure(call: Promise<unknown>): Promise<unknown> {
  return call.then(
    () => {
      throw new Error('expected the call to fail');
    },
    (error: unknown) => error,
  );
}

describe('an error answer keeps what the server said', () => {
  it('a 403 license refusal keeps its message, code and request id', async () => {
    const body = {
      Result: false,
      Errors: { Post: { License: 'Your license does not include Publishing' } },
      Codes: { Post: { License: 30004 } },
    };
    const api = createFakeApi([apiResponse(403, body)]);

    const error = await failure(
      api.client.publishing.posts.create({
        messageId: '005000000000001',
        credentialIds: '003000000000001',
      }),
    );

    expect(error).toBeInstanceOf(OktopostPermissionError);
    expect(error).toMatchObject({
      statusCode: 403,
      message: 'Your license does not include Publishing',
      errors: body.Errors,
      codes: body.Codes,
      messages: ['Your license does not include Publishing'],
      requestId: TRACE_ID,
    });
    expect(api.requests).toHaveLength(1);
  });

  it('a 401 keeps the sign-in failure the API names', async () => {
    const body = {
      Result: false,
      Errors: { Auth: { NotFound: 'Could not find user or account' } },
      Codes: { Auth: { NotFound: -1 } },
    };
    const api = createFakeApi([apiResponse(401, body)]);

    const error = await failure(api.client.me());

    expect(error).toBeInstanceOf(OktopostAuthError);
    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({
      statusCode: 401,
      message: 'Could not find user or account',
      errors: body.Errors,
      codes: body.Codes,
      requestId: TRACE_ID,
    });
  });

  it('a 404 for a missing entity keeps the reason, which tells it apart from another 404', async () => {
    const body = {
      Result: false,
      Errors: { API: { Error: 'Integration not found' } },
      Codes: { API: { Error: -1 } },
    };
    const api = createFakeApi([apiResponse(404, body)]);

    const error = await failure(
      api.client.leads.links.replace({
        integrationId: '014000000000001',
        linkedRecordId: '00Q5e00000AbCdE',
        newLinkedRecordId: '00Q5e00000FgHiJ',
      }),
    );

    expect(error).toBeInstanceOf(OktopostNotFoundError);
    expect(error).toMatchObject({
      message: 'Integration not found',
      errors: body.Errors,
      codes: body.Codes,
      requestId: TRACE_ID,
    });
  });

  it('a 404 for an unknown route, whose Errors is an empty list, keeps the default message', async () => {
    const api = createFakeApi([
      new Response(JSON.stringify({ Result: false, Errors: [] }), { status: 404 }),
    ]);

    const error = await failure(api.client.publishing.tags.get('0AF000000000001'));

    expect(error).toBeInstanceOf(OktopostNotFoundError);
    expect(error).toMatchObject({
      message: 'The requested resource was not found',
      errors: undefined,
      codes: undefined,
      messages: [],
      requestId: undefined,
    });
  });

  it('a 404 with a specific reason and the default text keeps the specific one as the message', async () => {
    // The path is made up: the test is about an answer with two messages.
    const body = {
      Result: false,
      Errors: {
        Resource: { NotFound: 'Resource with ID 1 not found' },
        API: { Error: 'The page you are looking for was not found' },
      },
      Codes: { Resource: { NotFound: -1 }, API: { Error: -1 } },
    };
    const api = createFakeApi([apiResponse(404, body)]);

    const error = await failure(api.client.getHttpClient().get('/some-resource/1'));

    expect(error).toBeInstanceOf(OktopostNotFoundError);
    expect(error).toMatchObject({
      message: 'Resource with ID 1 not found',
      messages: ['Resource with ID 1 not found', 'The page you are looking for was not found'],
    });
  });

  it('an error sent as one message per key, without Codes, keeps its message', async () => {
    const body = { Result: false, Errors: { Error: 'Conversation must be open to reply' } };
    const api = createFakeApi([apiResponse(400, body)]);

    const error = await failure(
      api.client.inbox.conversations.reply('eit000000000001', { message: 'Thanks!' }),
    );

    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      message: 'Conversation must be open to reply',
      messages: ['Conversation must be open to reply'],
      errors: body.Errors,
      codes: undefined,
      requestId: TRACE_ID,
    });
  });

  it('a video that is still processing answers a list, whose message is kept', async () => {
    // uploads.validateVideo() turns this answer into null, so the raw client reads it here.
    const body = { Result: false, Errors: ['Please try again later'] };
    const api = createFakeApi([apiResponse(400, body)]);

    const error = await failure(api.client.getHttpClient().get('/video-validate/026000000000001'));

    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      message: 'Please try again later',
      errors: ['Please try again later'],
      messages: ['Please try again later'],
    });
  });

  it('a list of messages under a key keeps its first message', async () => {
    const body = {
      Result: false,
      Errors: {
        Errors: ['Unsupported status value. Supported: new, pending, linked, ignored, all'],
      },
    };
    const api = createFakeApi([apiResponse(400, body)]);

    const error = await failure(api.client.getHttpClient().get('/lead', { status: 'archived' }));

    expect(error).toMatchObject({
      message: 'Unsupported status value. Supported: new, pending, linked, ignored, all',
      messages: ['Unsupported status value. Supported: new, pending, linked, ignored, all'],
      errors: body.Errors,
    });
  });

  it('an upload refused with a single Error string keeps it as the message', async () => {
    const body = {
      Result: false,
      Error: 'Only http/https links are supported. Got: ftp://example.com/photo.jpg',
    };
    const api = createFakeApi([apiResponse(400, body)]);

    const error = await failure(
      api.client.media.uploads.create({ source: 'ftp://example.com/photo.jpg' }),
    );

    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      message: body.Error,
      messages: [body.Error],
      errors: undefined,
    });
  });

  it('a failed upload, answered 400 with Result true and an Error, keeps the Error', async () => {
    const body = { Result: true, Error: 'Unexpected Error' };
    const api = createFakeApi([apiResponse(400, body)]);

    const error = await failure(
      api.client.media.uploads.create({ source: 'https://example.com/photo.jpg' }),
    );

    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      message: 'Unexpected Error',
      messages: ['Unexpected Error'],
    });
  });

  it('a failure without any message keeps the default, and an empty Errors and Codes are dropped', async () => {
    const api = createFakeApi([apiResponse(400, { Result: false, Errors: [], Codes: [] })]);

    const error = await failure(
      api.client.inbox.cannedResponses.create({ name: 'Welcome', content: 'Hi there' }),
    );

    expect(error).toMatchObject({
      statusCode: 400,
      message: 'Unknown API error',
      errors: undefined,
      codes: undefined,
      messages: [],
      requestId: TRACE_ID,
    });
  });

  it('a JSON error the API did not write, such as a gateway sends, is named by its status', async () => {
    const api = createFakeApi([
      new Response(JSON.stringify({ message: 'Service Unavailable' }), { status: 503 }),
    ]);

    const error = await failure(api.client.me());

    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({
      statusCode: 503,
      message: 'Request failed with status 503',
      messages: [],
    });
  });

  it.each([
    ['GET', (api: ReturnType<typeof createFakeApi>) => api.client.me()],
    [
      'POST',
      (api: ReturnType<typeof createFakeApi>) =>
        api.client.publishing.tags.create({ tag: 'Launch' }),
    ],
  ])(
    'a 400 carrying the plan limit is a plan OktopostRateLimitError, and a %s without Retry-After is not resent',
    async (_method, call) => {
      // The API sends no Retry-After with this limit.
      const body = {
        Result: false,
        Errors: { API: { RateLimit: 'Rate limit exceeded' } },
        Codes: { API: { RateLimit: -1 } },
      };
      const api = createFakeApi([apiResponse(400, body), { Result: true }], { maxRetries: 3 });

      const error = await failure(call(api));

      expect(error).toBeInstanceOf(OktopostRateLimitError);
      expect(error).toBeInstanceOf(OktopostApiError);
      expect(error).toMatchObject({
        name: 'OktopostRateLimitError',
        statusCode: 400,
        limit: 'plan',
        retryAfter: undefined,
        message: 'Rate limit exceeded',
        errors: body.Errors,
        codes: body.Codes,
        requestId: TRACE_ID,
      });
      expect(api.requests).toHaveLength(1);
    },
  );

  it('a 429 that blocks the account keeps the request id', async () => {
    const api = createFakeApi([
      new Response('Too Many Requests', { status: 429, headers: { 'X-Trace-ID': TRACE_ID } }),
    ]);

    const error = await failure(api.client.me());

    expect(error).toBeInstanceOf(OktopostRateLimitError);
    expect(error).toMatchObject({ message: 'Too Many Requests', requestId: TRACE_ID });
  });

  it('an answer that is not JSON keeps the request id', async () => {
    const api = createFakeApi([
      new Response('<html><body>Internal Server Error</body></html>', {
        status: 500,
        headers: { 'X-Trace-ID': TRACE_ID },
      }),
    ]);

    const error = await failure(api.client.me());

    expect(error).toBeInstanceOf(OktopostError);
    expect(error).toMatchObject({ statusCode: 500, requestId: TRACE_ID });
  });

  it('a successful answer without the key the method reads keeps the request id', async () => {
    const api = createFakeApi([apiResponse(200, { Result: true })]);

    const error = await failure(api.client.account.users.get('00A000000000001'));

    expect(error).toMatchObject({ statusCode: 200, requestId: TRACE_ID });
  });
});

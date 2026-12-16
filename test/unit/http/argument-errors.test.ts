import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import type { Oktopost } from '../../../src/client.js';
import { OktopostArgumentError, OktopostError } from '../../../src/http/errors.js';
import { createFakeApi, type RecordedRequest } from '../../helpers/fake-api.js';
import {
  callByName,
  parameterNames,
  publicMethodNames,
  settle,
} from '../../helpers/public-methods.js';

const post = { messageId: '005000000000001', credentialIds: '003000000000001' };
const december = { fromDate: '2026-12-01', toDate: '2026-12-31' };

function cyclic(): Record<string, unknown> {
  const value: Record<string, unknown> = {};
  value.self = value;
  return value;
}

const REFUSED: Array<[argument: string, call: (client: Oktopost) => Promise<unknown>]> = [
  ['missing integration params', (c) => c.account.integrations.create(null as never)],
  ['missing update params', (c) => c.account.integrations.update('id', undefined as never)],
  ['missing board params', (c) => c.advocacy.boardMessages.delete(null as never)],
  ['missing post params', (c) => c.publishing.posts.update('id', null as never)],
  ['missing calendar params', (c) => c.publishing.calendar.get(null as never)],
  ['invalid filters', (c) => c.publishing.calendar.get({ ...december, filters: NaN as never })],
  ['invalid source', (c) => c.media.uploads.list({ source: 12 as never })],
  [
    'invalid source in a scan',
    (c) => c.media.uploads.listAll({ source: new Map() as never }).next(),
  ],
  ['invalid order', (c) => c.events.webhookLog.listAll('id', { _order: false as never }).next()],
  ...[NaN, Infinity, () => 1, Symbol('ignored'), new Map(), undefined].map(
    (result): [string, (c: Oktopost) => Promise<unknown>] => [
      'toJSON returning ' + typeof result,
      (c) =>
        c.account.integrations.executeAction('id', 'lead.create', {
          data: { toJSON: () => result },
        }),
    ],
  ),
  [
    'a payload that disappears',
    (c) => c.account.integrations.executeAction('id', 'lead.create', { toJSON: () => undefined }),
  ],
  [
    'an invalid date',
    (c) => c.account.integrations.executeAction('id', 'lead.create', { date: new Date(NaN) }),
  ],
  ['an empty id in the path', (c) => c.publishing.posts.get('')],
  ['an empty id in the query', (c) => c.publishing.postLog.listByPost('')],
  [
    'an empty id in the body',
    (c) => c.account.integrations.executeAction('', 'lead.create', { data: {} }),
  ],
  ['a dot segment as an id', (c) => c.publishing.tags.delete('..')],
  [
    'a Date in a form body',
    (c) => c.publishing.posts.create({ ...post, startDateTime: new Date(0) as never }),
  ],
  [
    'a lone surrogate in a form body',
    (c) => c.publishing.calendar.customEvents.create({ title: 'Launch \udfff', startDate: 1 }),
  ],
  ['NaN in the query', (c) => c.publishing.posts.list({ _page: NaN })],
  ['a Map as the parameters', (c) => c.getHttpClient().post('/tag', new Map([['tag', 'Launch']]))],
  [
    'a lone surrogate in a parameter name',
    (c) => c.getHttpClient().post('/tag', { '\ud800': 'Launch' }),
  ],
  [
    'NaN in JSON parameters',
    (c) => c.publishing.calendar.get({ ...december, filters: { campaigns: [NaN as never] } }),
  ],
  [
    'a payload that contains itself',
    (c) => c.account.integrations.executeAction('014000000000001', 'lead.create', cyclic()),
  ],
  [
    'a path that is not a string',
    (c) => c.getHttpClient().get(new URL('https://example.com/') as never),
  ],
  ['a path without the leading slash', (c) => c.getHttpClient().get('me')],
  [
    'a GET with a body',
    (c) => c.getHttpClient().request('GET', '/campaign', { body: { status: 'active' } }),
  ],
];

describe('an argument the SDK refuses', () => {
  it.each(REFUSED)('%s throws OktopostArgumentError and sends nothing', async (_, call) => {
    const onRequest = vi.fn();
    const { client, requests } = createFakeApi([{ Result: true }], { maxRetries: 2, onRequest });

    const error = await call(client).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostArgumentError);
    expect(error).toBeInstanceOf(OktopostError);
    expect(error).toMatchObject({ name: 'OktopostArgumentError', statusCode: undefined });
    expect(onRequest).not.toHaveBeenCalled();
    expect(requests).toEqual([]);
  });
});

it('keeps malformed string values out of the error message', async () => {
  const { client, requests } = createFakeApi([]);
  const error = await client.account.integrations
    .update('id', { settings: { password: 'private text\ud800' } })
    .catch((e: unknown) => e);
  expect(error).toBeInstanceOf(OktopostArgumentError);
  expect((error as Error).message).toContain('params.password');
  expect((error as Error).message).not.toContain('private text');
  expect(requests).toEqual([]);
});

class FieldsThatMethodsRewrite {
  readonly source = 'https://cdn.example.com/a+b.mp4';
  readonly tags = [];
  readonly campaignIds = [];
  readonly firstComment = null;
}

describe('the parameters of every resource method that takes some', () => {
  const { client } = createFakeApi([]);
  const isParams = (parameter: string) => /params$/i.test(parameter);
  const names = publicMethodNames(client).filter((name) =>
    parameterNames(client, name).some(isParams),
  );

  async function callWith(
    name: string,
    params: unknown,
  ): Promise<{ error: unknown; requests: RecordedRequest[] }> {
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);
    const args = parameterNames(api.client, name)
      .slice(0, -1)
      .map((parameter) => (isParams(parameter) ? params : '0X0000000000001'));
    const error = await settle(() => callByName(api.client, name, args));
    return { error, requests: api.requests };
  }

  it.each([
    ['a Promise', Promise.resolve({ name: 'Launch' }), 'an instance of Promise'],
    ['a Map', new Map([['name', 'Launch']]), 'an instance of Map'],
    ['a Date', new Date(0), 'a Date'],
    ['a class instance', new FieldsThatMethodsRewrite(), 'an instance of FieldsThatMethodsRewrite'],
    ['an array', ['Launch'], 'an array'],
    ['false', false, 'false'],
  ])('are refused when they are %s, and nothing is sent', async (_, params, shown) => {
    expect(names.length).toBeGreaterThan(100);

    for (const name of names) {
      const { error, requests } = await callWith(name, params);

      expect(error, name).toBeInstanceOf(OktopostArgumentError);
      expect(error, name).toMatchObject({
        message: expect.stringMatching(
          `^Cannot send params of [A-Z]+ /\\S+, which is ${shown}: pass a plain object$`,
        ),
      });
      expect(requests, name).toEqual([]);
    }
  });

  it.each([
    ['without a prototype', Object.assign(Object.create(null) as object, { note: 'Launch' })],
    ['from another realm', runInNewContext('({ note: "Launch" })') as object],
  ])('are sent when they are an object %s', async (_, params) => {
    expect(names.length).toBeGreaterThan(100);

    for (const name of names) {
      const { requests } = await callWith(name, params);

      expect(requests.length, name).toBeGreaterThan(0);
      expect(requests, name).toEqual((await callWith(name, { note: 'Launch' })).requests);
    }
  });
});

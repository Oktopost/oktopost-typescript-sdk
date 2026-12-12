import { describe, expect, it, vi } from 'vitest';
import type { Oktopost } from '../../../src/client.js';
import { OktopostArgumentError, OktopostError } from '../../../src/http/errors.js';
import { createFakeApi } from '../../helpers/fake-api.js';

const post = { messageId: '005000000000001', credentialIds: '003000000000001' };
const december = { fromDate: '2026-12-01', toDate: '2026-12-31' };

function cyclic(): Record<string, unknown> {
  const value: Record<string, unknown> = {};
  value.self = value;
  return value;
}

const REFUSED: Array<[argument: string, call: (client: Oktopost) => Promise<unknown>]> = [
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

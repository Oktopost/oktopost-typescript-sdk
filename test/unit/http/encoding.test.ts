import { runInNewContext } from 'node:vm';
import { BaseHttpClient } from '../../../src/http/base-client.js';
import { OktopostArgumentError } from '../../../src/http/errors.js';
import {
  CalendarCustomEventsResource,
  CalendarResource,
} from '../../../src/resources/publishing/calendar.js';
import { ConversationsResource } from '../../../src/resources/inbox/conversations.js';
import { AdvocatesResource } from '../../../src/resources/advocacy/advocates.js';
import { DashboardsResource } from '../../../src/resources/analytics/dashboards.js';
import { PostsResource } from '../../../src/resources/publishing/posts.js';
import { IntegrationsResource } from '../../../src/resources/account/integrations.js';

function createClientWithFetch() {
  const body = {
    Result: true,
    Items: [],
    Total: 0,
    Item: {},
    Post: {},
    Tags: [],
    Users: [],
    Data: [],
    Campaigns: [],
    Credentials: [],
    Media: [],
    Messages: [],
    Posts: [],
    FirstComments: [],
    Postlogs: [],
    CommentLogs: [],
    CustomEvents: [],
  };
  const fetch = vi.fn().mockResolvedValue(Response.json(body));
  const client = new BaseHttpClient({
    baseUrl: 'https://api.oktopost.com/v2',
    accountId: 'testAccount',
    apiKey: 'testKey',
    timeout: 30_000,
    maxRetries: 0,
    shareThrottle: false,
    fetch,
  });
  return { client, fetch };
}

function requestUrl(fetch: ReturnType<typeof vi.fn>): string {
  return decodeURIComponent(fetch.mock.calls[0][0] as string);
}

function requestBody(fetch: ReturnType<typeof vi.fn>): URLSearchParams {
  return new URLSearchParams((fetch.mock.calls[0][1] as RequestInit).body as string);
}

describe('bracket-notation encoding', () => {
  it('encodes array query params as key[]', async () => {
    const { client, fetch } = createClientWithFetch();
    const events = new CalendarCustomEventsResource(client);

    await events.list({ ids: ['a', 'b'] });

    const url = requestUrl(fetch);
    expect(url).toContain('ids[]=a');
    expect(url).toContain('ids[]=b');
  });

  it('encodes array body params as key[]', async () => {
    const { client, fetch } = createClientWithFetch();
    const events = new CalendarCustomEventsResource(client);

    await events.create({ title: 'Launch', startDate: 1, campaignIds: ['c1', 'c2'] });

    const body = requestBody(fetch);
    expect(body.getAll('campaignIds[]')).toEqual(['c1', 'c2']);
  });

  it('encodes scalar-array body params for updateTags', async () => {
    const { client, fetch } = createClientWithFetch();
    const conversations = new ConversationsResource(client);

    await conversations.updateTags('eit1', ['A', 'B']);

    const body = requestBody(fetch);
    expect(body.getAll('tags[]')).toEqual(['A', 'B']);
  });

  it('encodes array-of-objects body params for bulkInvite', async () => {
    const { client, fetch } = createClientWithFetch();
    const advocates = new AdvocatesResource(client);

    await advocates.bulkInvite({
      boardId: 'brd1',
      users: [{ email: 'user@oktopost.com', firstName: 'user', lastName: 'smith' }],
    });

    const body = requestBody(fetch);
    expect(body.get('boardId')).toBe('brd1');
    expect(body.get('users[0][email]')).toBe('user@oktopost.com');
    expect(body.get('users[0][firstName]')).toBe('user');
    expect(body.get('users[0][lastName]')).toBe('smith');
  });

  it('encodes nested-object query params for dashboard report filter', async () => {
    const { client, fetch } = createClientWithFetch();
    const dashboards = new DashboardsResource(client);

    await dashboards.getReportData('dash1', { id: 'w1', filter: { network: 'LinkedIn' } });

    const url = requestUrl(fetch);
    expect(url).toContain('id=w1');
    expect(url).toContain('filter[network]=LinkedIn');
  });

  it('encodes firstComment as a nested object on create', async () => {
    const { client, fetch } = createClientWithFetch();
    const posts = new PostsResource(client);

    await posts.create({
      messageId: '005',
      credentialIds: '003',
      firstComment: { text: 'Hello', media: '026' },
    });

    const body = requestBody(fetch);
    expect(body.get('firstComment[text]')).toBe('Hello');
    expect(body.get('firstComment[media]')).toBe('026');
  });

  it('encodes firstComment removal as firstComment=null on update', async () => {
    const { client, fetch } = createClientWithFetch();
    const posts = new PostsResource(client);

    await posts.update('004', { firstComment: null });

    const body = requestBody(fetch);
    expect(body.get('firstComment')).toBe('null');
  });

  it('encodes campaignIds[] on custom-event update', async () => {
    const { client, fetch } = createClientWithFetch();
    const events = new CalendarCustomEventsResource(client);

    await events.update('0ce000000000001', { campaignIds: ['x1', 'x2'] });

    const body = requestBody(fetch);
    expect(body.getAll('campaignIds[]')).toEqual(['x1', 'x2']);
  });

  it('keeps calendar filters as a JSON string (regression guard)', async () => {
    const { client, fetch } = createClientWithFetch();
    const calendar = new CalendarResource(client);

    const filters = { campaigns: ['002abc'], networks: ['Twitter'] };
    await calendar.get({ fromDate: '2024-01-01', toDate: '2024-01-31', filters });

    const body = requestBody(fetch);
    expect(body.get('fromDate')).toBe('2024-01-01');
    expect(body.get('filters')).toBeTruthy();
    expect(JSON.parse(body.get('filters')!)).toEqual(filters);
    expect(body.has('filters[campaigns][]')).toBe(false);
  });
});

describe('a value the encoder cannot send', () => {
  const sendable =
    'pass a string, a finite number, a bigint, a boolean, or an array or plain object of those';

  class Draft {
    constructor(readonly title: string) {}
  }

  it('rejects a Date before anything is sent, naming the parameter and what to pass', async () => {
    const { client, fetch } = createClientWithFetch();
    const posts = new PostsResource(client);

    const sent = posts.create({
      messageId: '005000000000001',
      credentialIds: '003000000000001',
      startDateTime: new Date('2026-12-08T10:00:00Z') as unknown as number,
    });

    await expect(sent).rejects.toThrow(OktopostArgumentError);
    await expect(sent).rejects.toThrow(
      "Cannot send params.startDateTime of POST /post, which is a Date: pass the date string or Unix time the parameter's type names",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ['a Map', new Map([['a', '1']]), 'an instance of Map'],
    ['a Set', new Set(['a']), 'an instance of Set'],
    ['a URL', new URL('https://example.com/a'), 'an instance of URL'],
    ['a class instance', new Draft('Launch'), 'an instance of Draft'],
    ['a symbol', Symbol('id'), 'a symbol'],
    ['a function', () => 'id', 'a function'],
  ])('rejects %s, which it used to drop or send as text', async (_case, value, kind) => {
    const { client, fetch } = createClientWithFetch();

    await expect(client.post('/raw', { name: 'Launch', value })).rejects.toThrow(
      `Cannot send params.value of POST /raw, which is ${kind}: ${sendable}`,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ['a 100,000-character name', 'A'.repeat(100_000), `${'A'.repeat(40)}…`],
    ['a newline in its name', 'Draft\nINFO forged log line', 'Draft\\nINFO forged log line'],
    [
      'a line separator and a C1 control in its name',
      'Draft\u2028\u0085INFO',
      'Draft\\u2028\\u0085INFO',
    ],
  ])('caps and escapes the name of a class with %s', async (_case, name, shown) => {
    const { client, fetch } = createClientWithFetch();
    const Named = { [name]: class {} }[name];

    await expect(client.post('/raw', { value: new Named() })).rejects.toThrow(
      `Cannot send params.value of POST /raw, which is an instance of ${shown}: ${sendable}`,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([NaN, Infinity, -Infinity])('rejects the number %s', async (value) => {
    const { client, fetch } = createClientWithFetch();

    await expect(client.post('/raw', { count: value })).rejects.toThrow(
      `Cannot send params.count of POST /raw, which is ${value}: pass a finite number`,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    [{ filter: { since: new Date(0) } }, 'params.filter.since'],
    [{ ids: ['a', new Date(0)] }, 'params.ids[1]'],
    [{ users: [{ email: 'ann@example.com', joined: new Date(0) }] }, 'params.users[0].joined'],
  ])('names the nested parameter in %o as %s, on the query string too', async (query, path) => {
    const { client, fetch } = createClientWithFetch();

    await expect(client.get('/raw', query)).rejects.toThrow(
      `Cannot send ${path} of GET /raw, which is a Date`,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('gives a Date from another realm the Date message', async () => {
    const { client, fetch } = createClientWithFetch();
    const since: unknown = runInNewContext('new Date(0)');

    await expect(client.get('/raw', { since })).rejects.toThrow(
      "Cannot send params.since of GET /raw, which is a Date: pass the date string or Unix time the parameter's type names",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects without waiting for the requests the throttle holds', async () => {
    vi.useFakeTimers();
    try {
      const fetch = vi.fn(async () => Response.json({ Result: true }));
      const client = new BaseHttpClient({
        baseUrl: 'https://api.oktopost.com/v2',
        accountId: 'testAccount',
        apiKey: 'testKey',
        timeout: 30_000,
        maxRetries: 0,
        fetch,
      });
      const queued = Array.from({ length: 3 }, () => client.get('/raw'));
      let error: unknown;
      client.post('/raw', { since: new Date(0) }).catch((e: unknown) => {
        error = e;
      });

      await vi.advanceTimersByTimeAsync(0);

      expect(error).toBeInstanceOf(OktopostArgumentError);
      expect(fetch).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1_000);
      await Promise.all(queued);
    } finally {
      vi.useRealTimers();
    }
  });

  it('rejects a number that is not finite in the calendar filters, which JSON would send as null', async () => {
    const { client, fetch } = createClientWithFetch();
    const calendar = new CalendarResource(client);

    await expect(
      calendar.get({
        fromDate: '2026-12-01',
        toDate: '2026-12-31',
        filters: { campaigns: ['002000000000001', NaN as never] },
      }),
    ).rejects.toMatchObject({
      message:
        'Cannot send params.filters.campaigns[1] of POST /calendar, which is NaN: pass a finite number',
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects a Set in an integration action payload, which JSON would send as {}', async () => {
    const { client, fetch } = createClientWithFetch();
    const integrations = new IntegrationsResource(client);

    await expect(
      integrations.executeAction('014000000000001', 'lead.create', {
        data: { tags: new Set(['customer']) },
      }),
    ).rejects.toMatchObject({
      message: `Cannot send payload.data.tags of POST /integration-action, which is an instance of Set: ${sendable}`,
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ['a function', () => '002000000000001'],
    ['a symbol', Symbol('002000000000001')],
  ])(
    'rejects %s in the calendar filters and in an integration action payload, which JSON would send as null or leave out',
    async (kind, value) => {
      const { client, fetch } = createClientWithFetch();
      const calendar = new CalendarResource(client);
      const integrations = new IntegrationsResource(client);

      await expect(
        calendar.get({
          fromDate: '2026-12-01',
          toDate: '2026-12-31',
          filters: { campaigns: [value as never] },
        }),
      ).rejects.toMatchObject({
        name: 'OktopostArgumentError',
        message: `Cannot send params.filters.campaigns[0] of POST /calendar, which is ${kind}: ${sendable}`,
      });
      await expect(
        integrations.executeAction('014000000000001', 'lead.create', {
          data: { campaign: value },
        }),
      ).rejects.toMatchObject({
        name: 'OktopostArgumentError',
        message: `Cannot send payload.data.campaign of POST /integration-action, which is ${kind}: ${sendable}`,
      });
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['a Map', new Map([['name', 'Launch']]), 'an instance of Map'],
    ['an array', ['Launch'], 'an array'],
  ])('rejects %s as the whole parameters', async (_case, params, kind) => {
    const { client, fetch } = createClientWithFetch();

    await expect(client.post('/raw', params)).rejects.toThrow(
      `Cannot send params of POST /raw, which is ${kind}: pass a plain object`,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('names the parameter that contains itself, in the body and on the query string', async () => {
    const { client, fetch } = createClientWithFetch();
    const params: Record<string, unknown> = { name: 'Launch' };
    params.parent = params;
    const users: unknown[] = [];
    users.push({ friends: users });

    const remedy = 'which contains itself: pass an object without circular references';
    await expect(client.post('/raw', params)).rejects.toMatchObject({
      name: 'OktopostArgumentError',
      message: `Cannot send params.parent of POST /raw, ${remedy}`,
    });
    await expect(client.get('/raw', { users })).rejects.toMatchObject({
      name: 'OktopostArgumentError',
      message: `Cannot send params.users[0].friends of GET /raw, ${remedy}`,
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('still sends one object under two parameters', async () => {
    const { client, fetch } = createClientWithFetch();
    const period = { days: 7 };

    await client.post('/raw', { current: period, previous: period });

    expect(decodeURIComponent(requestBody(fetch).toString())).toBe(
      'current[days]=7&previous[days]=7',
    );
  });

  it('still sends bigints, and plain objects without a prototype or from another realm', async () => {
    const { client, fetch } = createClientWithFetch();
    const bare = Object.assign(Object.create(null) as object, { k: 'v' });
    const otherRealm: unknown = runInNewContext('({ k: "w", list: [1, 2] })');

    await client.post('/raw', { big: 10n, bare, otherRealm });

    expect(requestBody(fetch).toString()).toBe(
      'big=10&bare%5Bk%5D=v&otherRealm%5Bk%5D=w&otherRealm%5Blist%5D%5B%5D=1&otherRealm%5Blist%5D%5B%5D=2',
    );
  });
});

describe('a boolean parameter', () => {
  it('is 1 or 0 in the query and in the body, nested ones too', async () => {
    const { client, fetch } = createClientWithFetch();

    await client.request('POST', '/raw', {
      query: { on: true, off: false },
      body: { on: true, off: false, nested: { off: false }, list: [true, false] },
    });

    expect(new URL(fetch.mock.calls[0][0] as string).search).toBe('?on=1&off=0');
    expect([...requestBody(fetch)]).toEqual([
      ['on', '1'],
      ['off', '0'],
      ['nested[off]', '0'],
      ['list[]', '1'],
      ['list[]', '0'],
    ]);
  });

  it('stays a JSON boolean in a parameter the SDK sends as JSON text', async () => {
    const { client, fetch } = createClientWithFetch();

    await new CalendarResource(client).get({
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
      filters: { showArchived: false, hasFirstComment: true },
    });

    expect(requestBody(fetch).get('filters')).toBe('{"showArchived":false,"hasFirstComment":true}');
  });
});

describe('a string with a lone surrogate', () => {
  const malformed = 'a string with a lone surrogate: pass well-formed Unicode';

  it('rejects one in a query parameter before anything is sent', async () => {
    const { client, fetch } = createClientWithFetch();
    const conversations = new ConversationsResource(client);

    await expect(conversations.list({ q: 'launch \ud83c' })).rejects.toThrow(
      `Cannot send params.q of GET /conversation, which is ${malformed}`,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects one nested in a query parameter', async () => {
    const { client, fetch } = createClientWithFetch();
    const advocates = new AdvocatesResource(client);

    const sent = advocates.list({
      boardId: 'BRD000000000001',
      customFields: { '0CF000000000001': ['0CO000000000001', '\udc00'] },
    });

    await expect(sent).rejects.toThrow(OktopostArgumentError);
    await expect(sent).rejects.toThrow(
      `Cannot send params.customFields.0CF000000000001[1] of GET /advocate, which is ${malformed}`,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects one in a body parameter and nested in one', async () => {
    const { client, fetch } = createClientWithFetch();
    const events = new CalendarCustomEventsResource(client);

    await expect(events.create({ title: 'Launch \udfff', startDate: 1 })).rejects.toThrow(
      `Cannot send params.title of POST /calendar/custom-events, which is ${malformed}`,
    );
    await expect(
      events.create({ title: 'Launch', startDate: 1, campaignIds: ['003000000000001', '\ud800'] }),
    ).rejects.toThrow(
      `Cannot send params.campaignIds[1] of POST /calendar/custom-events, which is ${malformed}`,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects one in an object nested in a list in the body, and in a key', async () => {
    const { client, fetch } = createClientWithFetch();
    const advocates = new AdvocatesResource(client);

    await expect(
      advocates.bulkUpdate({
        boardId: 'BRD000000000001',
        users: [{ userId: '00A000000000001', customFields: { '0CF000000000001': 'Sales\ud83c' } }],
      }),
    ).rejects.toThrow(
      `Cannot send params.users[0].customFields.0CF000000000001 of POST /advocate/bulk-update, which is ${malformed}`,
    );
    await expect(
      advocates.update('00A000000000001', {
        boardId: 'BRD000000000001',
        customFields: { '0CF\ud800': '0CO000000000001' },
      }),
    ).rejects.toThrow(
      `Cannot send a key of params.customFields of POST /advocate/00A000000000001, which is ${malformed}`,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects one in the calendar filters, which the SDK sends as JSON text', async () => {
    const { client, fetch } = createClientWithFetch();
    const calendar = new CalendarResource(client);

    await expect(
      calendar.get({
        fromDate: '2026-12-01',
        toDate: '2026-12-31',
        filters: { campaigns: ['002000000000001', '002\ud800'] },
      }),
    ).rejects.toMatchObject({
      message: `Cannot send params.filters.campaigns[1] of POST /calendar, which is ${malformed}`,
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects one in a key of an integration action payload, which the SDK sends as JSON text', async () => {
    const { client, fetch } = createClientWithFetch();
    const integrations = new IntegrationsResource(client);

    await expect(
      integrations.executeAction('014000000000001', 'lead.create', {
        data: { 'Last\udc00': 'Lovelace' },
      }),
    ).rejects.toMatchObject({
      message: `Cannot send a key of payload.data of POST /integration-action, which is ${malformed}`,
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('sends a surrogate pair, such as an emoji, as it is in the query and in the body', async () => {
    const query = createClientWithFetch();
    const body = createClientWithFetch();

    await new AdvocatesResource(query.client).list({ q: 'Jane 🎬' });
    await new CalendarCustomEventsResource(body.client).create({
      title: 'Launch 🎬',
      startDate: 1,
      campaignIds: ['🎬'],
    });

    expect(query.fetch.mock.calls[0][0]).toBe(
      'https://api.oktopost.com/v2/advocate?q=Jane+%F0%9F%8E%AC',
    );
    expect(requestBody(body.fetch).toString()).toBe(
      'title=Launch+%F0%9F%8E%AC&startDate=1&campaignIds%5B%5D=%F0%9F%8E%AC',
    );
    expect(requestBody(body.fetch).get('title')).toBe('Launch 🎬');
  });
});

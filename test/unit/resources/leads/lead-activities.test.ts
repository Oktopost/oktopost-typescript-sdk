import { describe, it, expect, expectTypeOf } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { id } from '../../../helpers/id.js';
import type { LeadActivity, LeadActivityListResponse } from '../../../../src/types/leads.js';

const API = 'https://api.oktopost.com/v2/lead-activity';

// Newest first, two activities per second, so a tie falls on the 100/101 page boundary.
function activityDate(n: number): string {
  const seconds = Math.floor(n / 2);
  return new Date(Date.UTC(2026, 11, 1, 12) - seconds * 1000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');
}

function activity(n: number) {
  return {
    Id: id('act', n),
    ContactId: '0ld000000000001',
    ActivityDate: activityDate(n),
    AccountId: '001000000000001',
    Type: 'click',
    Network: 'LinkedIn',
    ProfileId: null,
    PostlogId: '007000000000001',
    Data: { LinklogId: '009000000000001', PostlogId: '007000000000001' },
  };
}

function activities(from: number, count: number) {
  return Array.from({ length: count }, (_, i) => activity(from + i));
}

// Next can carry +, / and =, which the URL must encode.
const NEXT_1 = 'kXQh9+Vb2/0sTnEw4m1aYQ==';
const NEXT_2 = 'Zm9v+YmFy/YmF6cXV4==';

describe('leads.activities at the fetch boundary', () => {
  it('list sends the page size and the Next cursor, and returns Next', async () => {
    const body = { Result: true, Items: activities(1, 2), Next: NEXT_2 };
    const api = createFakeApi([body]);

    const result = await api.client.leads.activities.list({
      leadId: '0ld000000000001',
      _count: 2,
      next: NEXT_1,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}?leadId=0ld000000000001&_count=2&next=kXQh9%2BVb2%2F0sTnEw4m1aYQ%3D%3D`,
        body: undefined,
      },
    ]);
    expect(result).toStrictEqual({ Items: activities(1, 2), Next: NEXT_2 });
    expectTypeOf(result).toEqualTypeOf<LeadActivityListResponse>();
  });

  it.each([
    {
      stop: 'follows Next past the first 100 and stops at the empty page that ends the list',
      params: { leadId: '0ld000000000001' },
      replies: [
        { Result: true, Items: activities(1, 100), Next: NEXT_1 },
        { Result: true, Items: activities(101, 3), Next: NEXT_2 },
        { Result: true, Items: [] },
      ],
      urls: [
        `${API}?leadId=0ld000000000001&_count=100`,
        `${API}?leadId=0ld000000000001&_count=100&next=kXQh9%2BVb2%2F0sTnEw4m1aYQ%3D%3D`,
        `${API}?leadId=0ld000000000001&_count=100&next=Zm9v%2BYmFy%2FYmF6cXV4%3D%3D`,
      ],
      yielded: activities(1, 103),
    },
    {
      stop: 'reads one page and yields nothing for an account without activities',
      params: undefined,
      replies: [{ Result: true, Items: [] }],
      urls: [`${API}?_count=100`],
      yielded: [],
    },
  ])('listAll $stop', async ({ params, replies, urls, yielded }) => {
    const api = createFakeApi(replies);

    const collected = await Array.fromAsync(api.client.leads.activities.listAll(params));

    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual(
      urls.map((url) => `GET ${url}`),
    );
    expect(collected).toStrictEqual(yielded);
  });

  it('keeps the original date when the caller changes a yielded activity', async () => {
    const api = createFakeApi([
      { Result: true, Items: activities(1, 1), Next: NEXT_1 },
      { Result: true, Items: activities(2, 1), Next: NEXT_2 },
      { Result: true, Items: [] },
    ]);
    const seen = [];
    for await (const item of api.client.leads.activities.listAll()) {
      seen.push(item.Id);
      item.ActivityDate = '';
    }
    expect(seen).toEqual(activities(1, 2).map((item) => item.Id));
  });

  const oneDate = activities(1, 200).map((item) => ({ ...item, ActivityDate: activityDate(1) }));

  it.each([
    {
      page: 'a page of several dates',
      pages: [activities(1, 100)],
      problem:
        'the page after activities dated 2026-12-01 11:59:10 starts at 2026-12-01 12:00:00, ' +
        'so the API started the list over',
    },
    {
      page: 'a page whose activities share one date',
      pages: [oneDate.slice(0, 100)],
      problem: `the page that starts with the activity ${id('act', 1)} came again`,
    },
    {
      page: 'the first of two pages whose activities share one date',
      pages: [oneDate.slice(0, 100), oneDate.slice(100)],
      problem: `the page that starts with the activity ${id('act', 1)} came again`,
    },
  ])('listAll throws when the API sends $page again', async ({ pages, problem }) => {
    const api = createFakeApi(
      [...pages, pages[0]].map((Items) => ({ Result: true, Items, Next: NEXT_1 })),
    );

    const collected: LeadActivity[] = [];
    const iterate = async () => {
      for await (const item of api.client.leads.activities.listAll()) {
        collected.push(item);
      }
    };

    const error = await iterate().catch((e: unknown) => e);

    expect(error).toMatchObject({
      name: 'OktopostError',
      message: `GET /lead-activity did not apply next: ${problem}`,
    });
    expect(api.requests).toHaveLength(pages.length + 1);
    expect(collected).toEqual(pages.flat());
  });

  it('delete sends DELETE /lead-activity/:id with the lead id in the query and resolves to undefined', async () => {
    // The API reads no DELETE body.
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.leads.activities.delete('act000000000001', '0ld000000000001');

    expect(api.requests).toMatchObject([
      {
        method: 'DELETE',
        url: `${API}/act000000000001?leadId=0ld000000000001`,
        body: undefined,
      },
    ]);
    expect(result).toBeUndefined();
  });
});

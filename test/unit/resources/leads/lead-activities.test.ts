import { describe, it, expect, expectTypeOf } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { id } from '../../../helpers/id.js';
import { OktopostError } from '../../../../src/http/errors.js';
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

// LeadActivityController.php:109-125 answers {Items} plus Next when the page has items, and
// json() adds Result; each item is an OutboundLeadActivity (LeadActivityMapper.php:22-32), here a
// click, whose Data is ClickActivity::getApiData (ClickActivity.php:51-54).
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

// PaginationEncryption.php:20-27: Next is base64, so it carries +, / and =.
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

  it('listAll throws instead of starting over when the API does not apply next', async () => {
    // LeadActivityController.php:45-56,91-100: a next it cannot decrypt is dropped, and the
    // first page comes back with a fresh Next.
    const firstPage = activities(1, 100);
    const api = createFakeApi([
      { Result: true, Items: firstPage, Next: NEXT_1 },
      { Result: true, Items: firstPage, Next: NEXT_2 },
    ]);

    const collected: LeadActivity[] = [];
    const iterate = async () => {
      for await (const item of api.client.leads.activities.listAll()) {
        collected.push(item);
      }
    };

    const error = await iterate().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostError);
    expect((error as OktopostError).message).toBe(
      'GET /lead-activity did not apply next: the page after activities dated 2026-12-01 11:59:10 ' +
        'starts at 2026-12-01 12:00:00, so the API started the list over',
    );
    expect(api.requests).toHaveLength(2);
    expect(collected).toEqual(firstPage);
  });

  it('delete sends DELETE /lead-activity/:id with the lead id in the query and resolves to undefined', async () => {
    // LeadActivityController.php:128-135 reads leadId and id from the request parameters, and the
    // API reads no DELETE body; it answers success() (JsonResponse.php:200-203).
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

import { describe, it, expect, expectTypeOf } from 'vitest';
import { LeadActivitiesResource } from '../../../../src/resources/leads/lead-activities.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { OktopostError } from '../../../../src/http/errors.js';
import type { LeadActivity, LeadActivityListResponse } from '../../../../src/types/leads.js';

describe('LeadActivitiesResource', () => {
  it('delete calls DELETE /lead-activity/{id} with leadId query', async () => {
    const http = createMockHttpClient();
    const activities = new LeadActivitiesResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await activities.delete('la1', 'l1');

    expect(http.delete).toHaveBeenCalledWith('/lead-activity/la1', { leadId: 'l1' });
    expect(result).toBeUndefined();
  });
});

const API = 'https://api.oktopost.com/v2/lead-activity';

// Newest first, two activities per second, so a tie falls on the 100/101 page boundary.
function activityDate(n: number): string {
  const seconds = Math.floor(n / 2);
  return new Date(Date.UTC(2026, 11, 1, 12) - seconds * 1000).toISOString().slice(0, 19).replace('T', ' ');
}

// LeadActivityController.php:109-125 answers {Items} plus Next when the page has items, and
// json() adds Result; each item is an OutboundLeadActivity (LeadActivityMapper.php:22-32), here a
// click, whose Data is ClickActivity::getApiData (ClickActivity.php:51-54).
function activity(n: number) {
  return {
    Id: `act${String(n).padStart(12, '0')}`,
    ContactId: '0ld000000000001',
    ActivityDate: activityDate(n),
    AccountId: '001000000000001',
    Type: 'click',
    Network: 'LinkedIn',
    ProfileId: null,
    PostlogId: '006000000000001',
    Data: { LinklogId: '00L000000000001', PostlogId: '006000000000001' },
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

    expect(api.requests[0]).toMatchObject({
      method: 'GET',
      url: `${API}?leadId=0ld000000000001&_count=2&next=kXQh9%2BVb2%2F0sTnEw4m1aYQ%3D%3D`,
    });
    expect(result).toEqual({ Items: activities(1, 2), Next: NEXT_2 });
    expectTypeOf(result).toEqualTypeOf<LeadActivityListResponse>();
  });

  it('listAll follows Next past the first 100 until a page comes back empty', async () => {
    const api = createFakeApi([
      { Result: true, Items: activities(1, 100), Next: NEXT_1 },
      { Result: true, Items: activities(101, 3), Next: NEXT_2 },
      { Result: true, Items: [] },
    ]);

    const collected = [];
    for await (const item of api.client.leads.activities.listAll({ leadId: '0ld000000000001' })) {
      collected.push(item);
    }

    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([
      `GET ${API}?leadId=0ld000000000001&_count=100`,
      `GET ${API}?leadId=0ld000000000001&_count=100&next=kXQh9%2BVb2%2F0sTnEw4m1aYQ%3D%3D`,
      `GET ${API}?leadId=0ld000000000001&_count=100&next=Zm9v%2BYmFy%2FYmF6cXV4%3D%3D`,
    ]);
    expect(collected).toEqual(activities(1, 103));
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
    expect((error as OktopostError).message).toMatch(/^GET \/lead-activity did not apply next/);
    expect(api.requests).toHaveLength(2);
    expect(collected).toEqual(firstPage);
  });

  it('listAll yields nothing for an account without activities', async () => {
    const api = createFakeApi([{ Result: true, Items: [] }]);

    const collected = [];
    for await (const item of api.client.leads.activities.listAll()) {
      collected.push(item);
    }

    expect(api.requests.map((r) => r.url)).toEqual([`${API}?_count=100`]);
    expect(collected).toEqual([]);
  });
});

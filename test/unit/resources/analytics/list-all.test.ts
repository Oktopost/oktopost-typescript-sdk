import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../../src/client.js';
import { click, dashboardListItem } from '../../../fixtures/analytics/rows.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

interface PagedList {
  name: string;
  listAll: (client: Oktopost) => AsyncIterable<unknown>;
  url: string;
  pageSize: number;
  row: (index: number) => object;
}

// Both lists answer through a query that pages by _page and _count and sends Total.
const LISTS: PagedList[] = [
  {
    // QueryClicks takes 10, 25, 50, 100 or 200 per page (QueryClicks.php:109-110).
    name: 'analytics.clicks.listAll',
    listAll: (c) => c.analytics.clicks.listAll({ campaignId: '002000000000001', convertsOnly: 1 }),
    url: '/click?campaignId=002000000000001&convertsOnly=1&',
    pageSize: 200,
    row: click,
  },
  {
    // DashboardQuery pages by any size it is given (DashboardController.php:26-39).
    name: 'analytics.dashboards.listAll',
    listAll: (c) => c.analytics.dashboards.listAll({ search: 'Weekly', visibility: 'shared' }),
    url: '/dashboard?search=Weekly&visibility=shared&',
    pageSize: 100,
    row: dashboardListItem,
  },
];

describe('listAll of every analytics list', () => {
  it.each(LISTS.map((list) => [list.name, list] as const))(
    '%s reads past the first page and stops once it has Total items',
    async (_, { listAll, url, pageSize, row }) => {
      const rows = Array.from({ length: pageSize + 1 }, (_, index) => row(index));
      const api = createFakeApi([
        { Result: true, Items: rows.slice(0, pageSize), Total: rows.length },
        { Result: true, Items: rows.slice(pageSize), Total: rows.length },
      ]);

      const items = await Array.fromAsync(listAll(api.client));

      expect(items).toEqual(rows);
      expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([
        `GET ${API}${url}_page=0&_count=${pageSize}`,
        `GET ${API}${url}_page=1&_count=${pageSize}`,
      ]);
    },
  );

  it.each(LISTS.map((list) => [list.name, list] as const))(
    '%s reads one page of an empty list',
    async (_, { listAll, url, pageSize }) => {
      const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

      const items = await Array.fromAsync(listAll(api.client));

      expect(items).toEqual([]);
      expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([
        `GET ${API}${url}_page=0&_count=${pageSize}`,
      ]);
    },
  );
});

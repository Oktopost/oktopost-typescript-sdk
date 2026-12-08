import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../../src/client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';
const TAB = '018000000000001';

type Row = Record<string, unknown>;

interface PagedList {
  name: string;
  listAll: (client: Oktopost) => AsyncIterable<unknown>;
  urls: [string, string];
  row: (index: number) => Row;
}

const id = (prefix: string, index: number) => `${prefix}${String(index).padStart(12, '0')}`;

const LISTS: PagedList[] = [
  {
    // StreamController::indexAction answers JsonResponse::query() over QueryStream, filtered by
    // streamTabId (StreamController.php:200-213); a row is QueryStream's eight columns with Position
    // cast to int (QueryStream.php:13-36).
    name: 'streams.streams.listAll',
    listAll: (c) => c.streams.streams.listAll({ streamTabId: TAB, _order: 'position,1' }),
    urls: [
      `/stream?streamTabId=${TAB}&_order=position%2C1&_page=0&_count=100`,
      `/stream?streamTabId=${TAB}&_order=position%2C1&_page=1&_count=100`,
    ],
    row: (i) => ({
      Id: id('00F', i),
      Created: '2026-12-01 09:00:00',
      Name: `Mentions ${i}`,
      Network: 'Twitter',
      Type: 'tw.mention',
      StreamTabId: TAB,
      CredentialId: '003000000000001',
      Position: i,
    }),
  },
  {
    // StreamTabController::indexAction answers JsonResponse::query() over QueryStreamTabs
    // (StreamTabController.php:40-46, QueryStreamTabs.php:19-24); a tab starts active
    // (Monitorlist.php:31).
    name: 'streams.tabs.listAll',
    listAll: (c) => c.streams.tabs.listAll({ _order: 'name,1' }),
    urls: [
      '/stream-tab?_order=name%2C1&_page=0&_count=100',
      '/stream-tab?_order=name%2C1&_page=1&_count=100',
    ],
    row: (i) => ({
      Id: id('018', i),
      Name: `Tab ${i}`,
      Status: 'active',
      Created: '2026-12-01 09:00:00',
    }),
  },
];

describe('streams listAll', () => {
  it.each(LISTS.map((list) => [list.name, list] as const))(
    '%s sends the filters with each page, reads past the first page and stops at Total',
    async (_, { listAll, urls, row }) => {
      // JsonResponse::query() puts Result before Items and Total (JsonResponse.php:240-256).
      const rows = Array.from({ length: 101 }, (_, index) => row(index + 1));
      const api = createFakeApi([
        { Result: true, Items: rows.slice(0, 100), Total: 101 },
        { Result: true, Items: rows.slice(100), Total: 101 },
      ]);

      const items = await Array.fromAsync(listAll(api.client));

      expect(api.requests.map((r) => `${r.method} ${r.url} ${r.body}`)).toEqual(
        urls.map((url) => `GET ${API}${url} undefined`),
      );
      expect(items).toEqual(rows);
    },
  );
});

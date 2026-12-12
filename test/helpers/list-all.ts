import { describe, expect, it } from 'vitest';
import type { Oktopost } from '../../src/client.js';
import { createFakeApi } from './fake-api.js';

const API = 'https://api.oktopost.com/v2';

type Row = Record<string, unknown>;

export interface PagedList {
  /** The method's path on the client, such as `publishing.tags.listAll`. */
  name: string;
  listAll: (client: Oktopost) => AsyncIterable<unknown>;
  /** What every page is requested with, up to `_page`. */
  url: string;
  pageSize?: number;
  row: (index: number) => Row;
  /** How the endpoint wraps a page, when it is not JsonResponse::query(). */
  page?: (rows: Row[], total: number) => object;
  /** The item the SDK yields for a row, when it is not the row as sent. */
  item?: (row: Row) => Row;
}

// JsonResponse::query() (library/Oktopost/Web/JsonResponse.php:240-256).
const itemsAndTotal = (rows: Row[], total: number) => ({ Result: true, Items: rows, Total: total });

export function describeListAll(lists: PagedList[]): void {
  describe('listAll of every list that pages', () => {
    it.each(lists.map((list) => [list.name, list] as const))(
      '%s sends its filters with each page, reads past the first and stops once it has Total items',
      async (_, list) => {
        const { listAll, url, pageSize = 100, row } = list;
        const { page = itemsAndTotal, item = (sent: Row) => sent } = list;
        const total = pageSize + 1;
        const rows = Array.from({ length: total }, (_, index) => row(index + 1));
        const api = createFakeApi([
          page(rows.slice(0, pageSize), total),
          page(rows.slice(pageSize), total),
        ]);

        const items = await Array.fromAsync(listAll(api.client));

        expect(items).toStrictEqual(rows.map(item));
        expect(api.requests).toMatchObject(
          [0, 1].map((index) => ({
            method: 'GET',
            url: `${API}${url}_page=${index}&_count=${pageSize}`,
            body: undefined,
          })),
        );
      },
    );
  });
}

import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../../src/client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import {
  BOARD,
  advocateRow,
  boardRow,
  storyRow,
  topicRow,
} from '../../../fixtures/advocacy/rows.js';

const API = 'https://api.oktopost.com/v2';

type Row = Record<string, unknown>;

interface PagedList {
  name: string;
  listAll: (client: Oktopost) => AsyncIterable<unknown>;
  urls: [string, string];
  row: (index: number) => Row;
  page: (rows: Row[], total: number) => object;
}

// JsonResponse::query() and JsonResponse::response() (library/Oktopost/Web/JsonResponse.php:101-154,
// 240-256) put Result before the controller's Items and Total.
const itemsAndTotal = (rows: Row[], total: number) => ({ Result: true, Items: rows, Total: total });

const LISTS: PagedList[] = [
  {
    // AdvocateController::indexAction answers AdvocatesQueryDAO::query(): Items and Total
    // (AdvocateController.php:652-681, AdvocatesQueryDAO.php:672-678); _page and _count from
    // AdvocatesQueryParser.php:139-147.
    name: 'advocacy.advocates.listAll',
    listAll: (c) =>
      c.advocacy.advocates.listAll({ boardId: BOARD, role: 'contributor', _order: 'shares,0' }),
    urls: [
      `/advocate?boardId=${BOARD}&role=contributor&_order=shares%2C0&_page=0&_count=100`,
      `/advocate?boardId=${BOARD}&role=contributor&_order=shares%2C0&_page=1&_count=100`,
    ],
    row: advocateRow,
    page: itemsAndTotal,
  },
  {
    // BoardController::indexAction drops _count, so QueryBoards serves its first page rule, 100
    // (BoardController.php:45-53, QueryBoards.php:134-135).
    name: 'advocacy.boards.listAll',
    listAll: (c) => c.advocacy.boards.listAll(),
    urls: ['/board?_page=0&_count=100', '/board?_page=1&_count=100'],
    row: boardRow,
    page: itemsAndTotal,
  },
  {
    // StoryController::indexAction answers StoryQuery::queryByPageNumber(): Count, Offset, Total and
    // Items (StoryController.php:920-926, StoryQuery.php:343-363); _count 1-100 (:837-840).
    name: 'advocacy.stories.listAll',
    listAll: (c) => c.advocacy.stories.listAll({ boardId: BOARD, status: 'published' }),
    urls: [
      `/story?boardId=${BOARD}&status=published&_page=0&_count=100`,
      `/story?boardId=${BOARD}&status=published&_page=1&_count=100`,
    ],
    row: storyRow,
    page: (rows, total) => ({
      Result: true,
      Count: rows.length,
      Offset: 0,
      Total: total,
      Items: rows,
    }),
  },
  {
    // BoardTopicController::indexAction answers JsonResponse::query() over QueryTopic, which pages
    // 1-1000 (BoardTopicController.php:43-57, QueryTopic.php:82-86).
    name: 'advocacy.topics.listAll',
    listAll: (c) => c.advocacy.topics.listAll({ boardId: BOARD, q: 'Product' }),
    urls: [
      `/board-topic?boardId=${BOARD}&q=Product&_page=0&_count=100`,
      `/board-topic?boardId=${BOARD}&q=Product&_page=1&_count=100`,
    ],
    row: topicRow,
    page: itemsAndTotal,
  },
];

describe('advocacy listAll', () => {
  it.each(LISTS.map((list) => [list.name, list] as const))(
    '%s sends the filters with each page, reads past the first page and stops at Total',
    async (_, { listAll, urls, row, page }) => {
      const rows = Array.from({ length: 101 }, (_, index) => row(index + 1));
      const api = createFakeApi([page(rows.slice(0, 100), 101), page(rows.slice(100), 101)]);

      const items = await Array.fromAsync(listAll(api.client));

      expect(api.requests.map((r) => `${r.method} ${r.url} ${r.body}`)).toEqual(
        urls.map((url) => `GET ${API}${url} undefined`),
      );
      expect(items).toEqual(rows);
    },
  );
});

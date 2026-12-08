import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../../src/client.js';
import { cannedResponse, conversationTag } from '../../../fixtures/inbox/rows.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

interface PagedList {
  name: string;
  listAll: (client: Oktopost) => AsyncIterable<unknown>;
  url: string;
  pageSize: number;
  row: (index: number) => object;
}

const LISTS: PagedList[] = [
  {
    // CannedResponseQuery pages by any size it is given and answers Total and Items
    // (CannedResponseController.php:47-58, CannedResponseQuery.php:155-197).
    name: 'inbox.cannedResponses.listAll',
    listAll: (c) => c.inbox.cannedResponses.listAll({ q: 'Welcome', _order: 'name,1' }),
    url: '/canned-response?q=Welcome&_order=name%2C1&',
    pageSize: 100,
    row: cannedResponse,
  },
  {
    // QueryConversationTags caps the page size at 20 (QueryConversationTags.php:55-58) and answers
    // through JsonResponse::query() (ConversationTagController.php:39-52).
    name: 'inbox.conversationTags.listAll',
    listAll: (c) => c.inbox.conversationTags.listAll({ q: 'Tag', _order: 'tag,1' }),
    url: '/conversation-tag?q=Tag&_order=tag%2C1&',
    pageSize: 20,
    row: conversationTag,
  },
];

describe('listAll of every inbox list', () => {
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

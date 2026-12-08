import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../../src/client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { campaignRow } from '../../../fixtures/publishing/campaigns.js';
import { linkRow } from '../../../fixtures/publishing/links.js';
import { postRow, profiles } from '../../../fixtures/publishing/posts.js';
import { tagRow } from '../../../fixtures/publishing/tags.js';

const API = 'https://api.oktopost.com/v2';

type Row = Record<string, unknown>;

interface PagedList {
  name: string;
  urls: [string, string];
  listAll: (client: Oktopost) => AsyncIterable<unknown>;
  row: (index: number) => Row;
  /** The item the SDK yields for a row, when it is not the row as sent. */
  item?: (row: Row) => Row;
}

const id = (prefix: string, index: number) => `${prefix}${String(index + 1).padStart(12, '0')}`;

// Each list answers JsonResponse::query(), { Items, Total }, with the rows its query selects.
const LISTS: PagedList[] = [
  {
    // CampaignController.php:87-106, QueryCampaignIndex.php:118-132 (1 to 200 a page).
    name: 'publishing.campaigns.listAll',
    urls: [
      '/campaign?q=launch&status=active%2Cpaused&_order=name%2C1&_page=0&_count=100',
      '/campaign?q=launch&status=active%2Cpaused&_order=name%2C1&_page=1&_count=100',
    ],
    listAll: (c) =>
      c.publishing.campaigns.listAll({ q: 'launch', status: 'active,paused', _order: 'name,1' }),
    row: (i) => ({ ...campaignRow, Id: id('002', i), Name: `Product launch ${i}` }),
  },
  {
    // LinkController.php:16-26, 49-79; QueryLinks.php:20-40 (25, 50 or 100 a page).
    name: 'publishing.links.listAll',
    urls: [
      '/link?credentialIds=003000000000001&_order=created%2C1&_page=0&_count=100',
      '/link?credentialIds=003000000000001&_order=created%2C1&_page=1&_count=100',
    ],
    listAll: (c) =>
      c.publishing.links.listAll({ credentialIds: '003000000000001', _order: 'created,1' }),
    row: (i) => ({ ...linkRow, Id: id('008', i), Hash: `aB${String(i).padStart(4, '0')}` }),
  },
  {
    // PostController.php:451-477, 775-811; QueryPosts.php:41-44 joins the profiles with a comma.
    name: 'publishing.posts.listAll',
    urls: [
      '/post?campaignId=002000000000001&status=complete&source=API&before=2026-12-31+00%3A00%3A00' +
        '&_order=startDateTime%2C0&_page=0&_count=100',
      '/post?campaignId=002000000000001&status=complete&source=API&before=2026-12-31+00%3A00%3A00' +
        '&_order=startDateTime%2C0&_page=1&_count=100',
    ],
    listAll: (c) =>
      c.publishing.posts.listAll({
        campaignId: '002000000000001',
        status: 'complete',
        source: 'API',
        before: '2026-12-31 00:00:00',
        _order: 'startDateTime,0',
      }),
    row: (i) => ({ ...postRow, Id: id('004', i) }),
    item: (row) => ({ ...row, Credentials: profiles }),
  },
  {
    // TagController.php:63-70, QueryMessageTags.php:19-24, 48-61 (1 to 1000 a page).
    name: 'publishing.tags.listAll',
    urls: ['/tag?_order=tag%2C1&_page=0&_count=100', '/tag?_order=tag%2C1&_page=1&_count=100'],
    listAll: (c) => c.publishing.tags.listAll({ _order: 'tag,1' }),
    row: (i) => ({ ...tagRow, Id: id('0AF', i), Tag: `Tag ${i}` }),
  },
];

describe('listAll of every publishing list that pages', () => {
  it.each(LISTS.map((list) => [list.name, list] as const))(
    '%s sends its filters on each page, reads past the first and stops once it has Total items',
    async (_, { urls, listAll, row, item = (sent) => sent }) => {
      const rows = Array.from({ length: 101 }, (_, index) => row(index));
      const api = createFakeApi([
        { Result: true, Items: rows.slice(0, 100), Total: 101 },
        { Result: true, Items: rows.slice(100), Total: 101 },
      ]);

      const items = await Array.fromAsync(listAll(api.client));

      expect(items).toEqual(rows.map(item));
      expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual(
        urls.map((url) => `GET ${API}${url}`),
      );
    },
  );
});

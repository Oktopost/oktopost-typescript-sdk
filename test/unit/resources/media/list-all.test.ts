import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../../src/client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { mediaItem } from '../../../fixtures/media/media.js';
import { upload } from '../../../fixtures/media/uploads.js';

const API = 'https://api.oktopost.com/v2';

type Row = Record<string, unknown>;

interface PagedList {
  name: string;
  urls: [string, string];
  listAll: (client: Oktopost) => AsyncIterable<unknown>;
  row: (index: number) => Row;
}

const id = (prefix: string, index: number) => `${prefix}${String(index + 1).padStart(12, '0')}`;

// Each list answers { Items, Total } with the rows its query selects.
const LISTS: PagedList[] = [
  {
    // MediaController.php:84-88, QueryMedia.php:56-100, 110-152 (100 is one of its page sizes).
    name: 'media.media.listAll',
    urls: [
      '/media?type=Video&folderId=&_page=0&_count=100',
      '/media?type=Video&folderId=&_page=1&_count=100',
    ],
    listAll: (c) => c.media.media.listAll({ type: 'Video', folderId: '' }),
    row: (i) => ({
      ...mediaItem,
      Id: id('026', i),
      FolderId: null,
      Type: 'Video',
      Name: `clip-${i}.mp4`,
      MimeType: 'video/mp4',
    }),
  },
  {
    // UploadController.php:147-173 (1 to 100 a page), each row through formatObject (:106-123).
    name: 'media.uploads.listAll',
    urls: [
      '/upload?status=complete&_page=0&_count=100',
      '/upload?status=complete&_page=1&_count=100',
    ],
    listAll: (c) => c.media.uploads.listAll({ status: 'complete' }),
    row: (i) => ({ ...upload, Id: id('0up', i), MediaId: id('026', i) }),
  },
];

describe('listAll of every media list that pages', () => {
  it.each(LISTS.map((list) => [list.name, list] as const))(
    '%s sends its filters on each page, reads past the first and stops once it has Total items',
    async (_, { urls, listAll, row }) => {
      const rows = Array.from({ length: 101 }, (_, index) => row(index));
      const api = createFakeApi([
        { Result: true, Items: rows.slice(0, 100), Total: 101 },
        { Result: true, Items: rows.slice(100), Total: 101 },
      ]);

      const items = await Array.fromAsync(listAll(api.client));

      expect(items).toEqual(rows);
      expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual(
        urls.map((url) => `GET ${API}${url}`),
      );
    },
  );
});

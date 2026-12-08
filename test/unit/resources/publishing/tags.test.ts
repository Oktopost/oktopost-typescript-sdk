import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { tag, tagRow } from '../../../fixtures/publishing/tags.js';

const API = 'https://api.oktopost.com/v2';

describe('publishing.tags', () => {
  it('get reads the tag at its path', async () => {
    const api = createFakeApi([{ Result: true, Tag: tag }]);

    const result = await api.client.publishing.tags.get(tag.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/tag/0AF000000000001`, body: undefined },
    ]);
    expect(result).toEqual(tag);
  });

  it('list sends its paging and order, and returns the page', async () => {
    // TagController.php:63-70 answers JsonResponse::query() with the parameters it reads
    // (OktoRestController::getDefaultQueryParams, :320-327); QueryMessageTags orders by these keys
    // and takes 1 to 1000 a page (QueryMessageTags.php:48-61).
    const second = { ...tagRow, Id: '0AF000000000002', Tag: 'Webinar' };
    const api = createFakeApi([{ Result: true, Items: [tagRow, second], Total: 502 }]);

    const page = await api.client.publishing.tags.list({
      _order: 'lastUsed,0|tag,1',
      _page: 2,
      _count: 250,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/tag?_order=lastUsed%2C0%7Ctag%2C1&_page=2&_count=250`,
        body: undefined,
      },
    ]);
    expect(page).toEqual({ Items: [tagRow, second], Total: 502 });
  });

  it('create posts the tag name, and returns the saved tag', async () => {
    // TagController.php:78-94 reads tag.
    const api = createFakeApi([{ Result: true, Tag: tag }]);

    const result = await api.client.publishing.tags.create({ tag: 'Product launch' });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/tag`, body: 'tag=Product+launch' },
    ]);
    expect(result).toEqual(tag);
  });

  it('update posts the new name, which the API routes to its update action', async () => {
    // POST /tag/:id reaches putAction (TagController.php:96-112), which reads tag and answers the
    // tag read back.
    const renamed = { ...tag, Tag: 'Launch', Modified: '2026-12-08 10:00:00' };
    const api = createFakeApi([{ Result: true, Tag: renamed }]);

    const result = await api.client.publishing.tags.update(tag.Id, { tag: 'Launch' });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/tag/0AF000000000001`, body: 'tag=Launch' },
    ]);
    expect(result).toEqual(renamed);
  });
});

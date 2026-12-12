import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { link, linkRecord, linkRow } from '../../../fixtures/publishing/links.js';

const API = 'https://api.oktopost.com/v2';

describe('publishing.links', () => {
  it('getByHash reads the link at its hash', async () => {
    // LinkController.php:28-47 reads the hash from the path (id).
    const api = createFakeApi([{ Result: true, Link: link }]);

    const result = await api.client.publishing.links.getByHash('aB3xY9');

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/link/aB3xY9`, body: undefined },
    ]);
    expect(result).toEqual(link);
  });

  it('getByHash gives an empty map for a link without UTM parameters', async () => {
    // Link::getQueryParams returns [] when no tag sets one (library/okt-core/Source/Link.php:188-205).
    const plain = { ...link, FinalUrl: link.LongUrl, Params: [] };
    const api = createFakeApi([{ Result: true, Link: plain }]);

    const result = await api.client.publishing.links.getByHash('aB3xY9');

    expect(result).toEqual({ ...plain, Params: {} });
  });

  it('list sends its filters, paging and order, and keeps one row per profile', async () => {
    // LinkController.php:16-26, 49-79 reads hash, ids and credentialIds (comma lists) and the
    // default query parameters; QueryLinks pages by 25, 50 or 100 and orders by created
    // (QueryLinks.php:34-40). A link whose post went to two profiles has a row for each (:20).
    const otherProfile = { ...linkRow, CredentialId: '003000000000002' };
    const api = createFakeApi([{ Result: true, Items: [linkRow, otherProfile], Total: 2 }]);

    const page = await api.client.publishing.links.list({
      hash: 'aB3xY9',
      credentialIds: '003000000000001,003000000000002',
      _page: 0,
      _count: 50,
      _order: 'created,1',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/link?hash=aB3xY9&credentialIds=003000000000001%2C003000000000002&_page=0&_count=50&_order=created%2C1`,
        body: undefined,
      },
    ]);
    expect(page).toEqual({ Items: [linkRow, otherProfile], Total: 2 });
  });

  it('update posts the long URL and returns the saved link', async () => {
    // POST /link/:id reaches putAction (LinkController.php:81-100), which reads longUrl.
    const updated = {
      ...linkRecord,
      LongUrl: 'https://www.oktopost.com/blog/b2b-social?utm_source=linkedin',
    };
    const api = createFakeApi([{ Result: true, Link: updated }]);

    const result = await api.client.publishing.links.update(linkRecord.Id, {
      longUrl: 'https://www.oktopost.com/blog/b2b-social?utm_source=linkedin',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/link/008000000000001`,
        body: 'longUrl=https%3A%2F%2Fwww.oktopost.com%2Fblog%2Fb2b-social%3Futm_source%3Dlinkedin',
      },
    ]);
    expect(result).toEqual(updated);
  });
});

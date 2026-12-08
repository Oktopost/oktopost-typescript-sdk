import { describe, it, expect } from 'vitest';
import { LinksResource } from '../../../../src/resources/publishing/links.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('LinksResource', () => {
  it('getByHash calls GET /link/{hash}', async () => {
    const http = createMockHttpClient();
    const links = new LinksResource(http);
    const mockLink = { Hash: 'abc123', LongUrl: 'https://example.com', ShortUrl: 'https://okt.to/abc123' };
    (http.get as any).mockResolvedValue({ Result: true, Link: mockLink });

    const result = await links.getByHash('abc123');

    expect(http.get).toHaveBeenCalledWith('/link/abc123');
    expect(result).toEqual(mockLink);
  });

  it('list calls GET /link with params', async () => {
    const http = createMockHttpClient();
    const links = new LinksResource(http);
    const mockResponse = { Result: true, Items: [{ Id: 'link1', Hash: 'abc123' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await links.list({ credentialIds: 'cred1' });

    expect(http.get).toHaveBeenCalledWith('/link', { credentialIds: 'cred1' });
    expect(result).toEqual({ Items: [{ Id: 'link1', Hash: 'abc123' }], Total: 1 });
  });

  it('listAll yields all items', async () => {
    const http = createMockHttpClient();
    const links = new LinksResource(http);
    (http.get as any).mockResolvedValueOnce({
      Result: true,
      Items: [{ Id: '1' }],
      Total: 1,
    });

    const items = [];
    for await (const item of links.listAll()) {
      items.push(item);
    }

    expect(items).toHaveLength(1);
  });
});

describe('links.update at the fetch boundary', () => {
  it('posts the long URL and returns the saved link', async () => {
    // LinkController.php:99 answers json('Link', $link->getData()): BaseObject's Id, Created,
    // Modified, then Link::_initData (library/Oktopost/Link.php:32-46).
    const link = {
      Id: '008000000000001',
      Created: '2026-10-12 14:03:11',
      Modified: '2026-12-07 09:41:52',
      AccountId: '001000000000001',
      CampaignId: '002000000000001',
      MessageId: '005000000000001',
      PostId: '004000000000001',
      PostlogId: '007000000000001',
      CommentId: '',
      CommentLogId: '',
      Hash: 'aB3xY9',
      LongUrl: 'https://www.oktopost.com/blog/b2b-social?utm_source=linkedin',
      ShortUrl: 'https://okt.to/aB3xY9',
      Clicks: 42,
      Converts: 3,
    };
    const api = createFakeApi([{ Result: true, Link: link }]);

    const result = await api.client.publishing.links.update('008000000000001', {
      longUrl: 'https://www.oktopost.com/blog/b2b-social?utm_source=linkedin',
    });

    expect(api.requests[0]).toMatchObject({
      method: 'POST',
      url: 'https://api.oktopost.com/v2/link/008000000000001',
      body: 'longUrl=https%3A%2F%2Fwww.oktopost.com%2Fblog%2Fb2b-social%3Futm_source%3Dlinkedin',
    });
    expect(result).toEqual(link);
  });
});

import { describe, it, expect } from 'vitest';
import { ConversationTagsResource } from '../../../../src/resources/inbox/conversation-tags.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import type { ConversationTagListParams } from '../../../../src/types/inbox.js';

describe('ConversationTagsResource', () => {
  it('get calls GET /conversation-tag/:id and returns Tag', async () => {
    const http = createMockHttpClient();
    const tags = new ConversationTagsResource(http);
    const tag = { Id: 'etg1', Value: 'Support' };
    (http.get as any).mockResolvedValue({ Result: true, Tag: tag });

    const result = await tags.get('etg1');

    expect(http.get).toHaveBeenCalledWith('/conversation-tag/etg1');
    expect(result).toEqual(tag);
  });

  it('update calls POST /conversation-tag/:id and returns BaseApiResponse', async () => {
    const http = createMockHttpClient();
    const tags = new ConversationTagsResource(http);
    (http.post as any).mockResolvedValue({ Result: true });

    const result = await tags.update('etg1', { tag: 'Customer Support' });

    expect(http.post).toHaveBeenCalledWith('/conversation-tag/etg1', { tag: 'Customer Support' });
    expect(result).toBeUndefined();
  });

  it('delete calls DELETE /conversation-tag/:id', async () => {
    const http = createMockHttpClient();
    const tags = new ConversationTagsResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await tags.delete('etg1');

    expect(http.delete).toHaveBeenCalledWith('/conversation-tag/etg1');
    expect(result).toBeUndefined();
  });
});

const API = 'https://api.oktopost.com/v2/conversation-tag';

// QueryConversationTags.php:16-21 selects Id, Created, Modified and Value; JsonResponse::query adds
// Result and Total (JsonResponse.php:247-252). Tag IDs are 15 characters starting with etg.
function tag(n: number) {
  return {
    Id: `etg${String(n).padStart(12, '0')}`,
    Created: '2026-11-02 08:15:00',
    Modified: '2026-11-02 08:15:00',
    Value: `Tag ${n}`,
  };
}

function tags(from: number, count: number) {
  return Array.from({ length: count }, (_, i) => tag(from + i));
}

describe('conversationTags at the fetch boundary', () => {
  it('list sends a page size of 20 when none is given, since the API default of 25 fails', async () => {
    const body = { Result: true, Items: tags(1, 2), Total: 2 };
    const api = createFakeApi([body]);

    const result = await api.client.inbox.conversationTags.list();

    expect(api.requests[0]).toMatchObject({ method: 'GET', url: `${API}?_count=20` });
    expect(result).toEqual({ Items: tags(1, 2), Total: 2 });
  });

  it('list sends the search, page, page size and order it is given', async () => {
    const body = { Result: true, Items: tags(6, 5), Total: 12 };
    const api = createFakeApi([body]);

    const result = await api.client.inbox.conversationTags.list({
      q: 'Sup',
      _page: 1,
      _count: 5,
      _order: 'created,0|tag,1',
    });

    expect(api.requests[0]).toMatchObject({
      method: 'GET',
      url: `${API}?q=Sup&_page=1&_count=5&_order=created%2C0%7Ctag%2C1`,
    });
    expect(result).toEqual({ Items: tags(6, 5), Total: 12 });
  });

  it('listAll pages by 20 until it has every tag', async () => {
    const api = createFakeApi([
      { Result: true, Items: tags(1, 20), Total: 45 },
      { Result: true, Items: tags(21, 20), Total: 45 },
      { Result: true, Items: tags(41, 5), Total: 45 },
    ]);

    const collected = [];
    for await (const item of api.client.inbox.conversationTags.listAll({ q: 'Tag' })) {
      collected.push(item);
    }

    expect(api.requests.map((r) => r.url)).toEqual([
      `${API}?q=Tag&_page=0&_count=20`,
      `${API}?q=Tag&_page=1&_count=20`,
      `${API}?q=Tag&_page=2&_count=20`,
    ]);
    expect(collected).toEqual(tags(1, 45));
  });

  it('listAll yields nothing for an inbox without tags', async () => {
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    const collected = [];
    for await (const item of api.client.inbox.conversationTags.listAll()) {
      collected.push(item);
    }

    expect(api.requests.map((r) => r.url)).toEqual([`${API}?_page=0&_count=20`]);
    expect(collected).toEqual([]);
  });

  it('rejects the page sizes and order keys the API refuses', () => {
    // @ts-expect-error - the API caps the page size at 20 (QueryConversationTags.php:55-58)
    const tooLarge: ConversationTagListParams = { _count: 25 };
    // @ts-expect-error - the API orders only by created and tag (QueryConversationTags.php:48-51)
    const byName: ConversationTagListParams = { _order: 'name,1' };
    // @ts-expect-error - every key joined by | is checked the same way (DataQueryValidator.php:106-111)
    const thenByName: ConversationTagListParams = { _order: 'created,0|name,1' };

    void [tooLarge, byName, thenByName];
  });
});

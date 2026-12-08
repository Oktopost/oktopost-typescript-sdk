import { describe, it, expect } from 'vitest';
import type { ConversationTagListParams } from '../../../../src/types/inbox.js';
import { conversationTag } from '../../../fixtures/inbox/rows.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2/conversation-tag';

function tags(from: number, count: number) {
  return Array.from({ length: count }, (_, i) => conversationTag(from + i));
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

  it('get resolves to the Tag with its inbox', async () => {
    // ConversationTagController::getAction maps the engagement Tag, InboxId included
    // (ConversationTagController.php:54-71, engagement/src/Engagement/Tag.php:21-29).
    const tag = { ...conversationTag(1), InboxId: 'ein000000000001' };
    const api = createFakeApi([{ Result: true, Tag: tag }]);

    const result = await api.client.inbox.conversationTags.get(tag.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/etg000000000001`, body: undefined },
    ]);
    expect(result).toStrictEqual(tag);
  });

  it('update posts the new text to the tag and resolves to undefined', async () => {
    // A POST to /conversation-tag/:id reaches putAction, which reads tag and answers success()
    // (ConversationTagController.php:73-92).
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.inbox.conversationTags.update('etg000000000001', {
      tag: 'Customer support',
    });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/etg000000000001`, body: 'tag=Customer+support' },
    ]);
    expect(result).toBeUndefined();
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

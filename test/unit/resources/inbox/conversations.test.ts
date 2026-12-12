import { describe, it, expect, expectTypeOf } from 'vitest';
import type { ConversationTimeline } from '../../../../src/types/inbox.js';
import { conversation } from '../../../fixtures/inbox/rows.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { id } from '../../../helpers/id.js';

const API = 'https://api.oktopost.com/v2/conversation';

function itemTags(...values: string[]) {
  return values.map((Value, index) => ({
    Id: id('etg', index + 1),
    Created: '2026-11-01 09:00:00',
    Modified: '2026-11-01 09:00:00',
    InboxId: 'ein000000000001',
    Value,
  }));
}

describe('conversations at the fetch boundary', () => {
  it('list sends the filters and page size it is given and resolves to the Conversations page', async () => {
    const api = createFakeApi([
      { Result: true, Conversations: { Total: 42, Items: [conversation(1), conversation(2)] } },
    ]);

    const page = await api.client.inbox.conversations.list({
      type: 'Post,Mention',
      status: 'open',
      network: 'Twitter',
      assignee_id: '00A000000000001,00A000000000002',
      tag: 'Support',
      q: 'webinar',
      _count: 50,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}?type=Post%2CMention&status=open&network=Twitter&assignee_id=00A000000000001%2C00A000000000002&tag=Support&q=webinar&_count=50`,
        body: undefined,
      },
    ]);
    expect(page).toStrictEqual({ Items: [conversation(1), conversation(2)], Total: 42 });
  });

  it('list sends no query when given no params', async () => {
    const api = createFakeApi([{ Result: true, Conversations: { Total: 0, Items: [] } }]);

    const page = await api.client.inbox.conversations.list();

    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([`GET ${API}`]);
    expect(page).toStrictEqual({ Items: [], Total: 0 });
  });

  it('get resolves to the Conversation with its tags', async () => {
    const sent = { ...conversation(1), Tags: itemTags('Support') };
    const api = createFakeApi([{ Result: true, Conversation: sent }]);

    const result = await api.client.inbox.conversations.get('eit000000000001');

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/eit000000000001`, body: undefined },
    ]);
    expect(result).toStrictEqual(sent);
  });

  it('updateStatus posts the status to the conversation and resolves to undefined', async () => {
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.inbox.conversations.updateStatus('eit000000000001', 'closed');

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/eit000000000001`, body: 'status=closed' },
    ]);
    expect(result).toBeUndefined();
  });

  it('assign posts the assignee and note and resolves to the Assignment', async () => {
    const assignment = { Ids: ['eit000000000001'], AssigneeId: '00A000000000002' };
    const api = createFakeApi([{ Result: true, Assignment: assignment }]);

    const result = await api.client.inbox.conversations.assign('eit000000000001', {
      assignee_id: '00A000000000002',
      note: 'VIP customer, answer today',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/eit000000000001/assign`,
        body: 'assignee_id=00A000000000002&note=VIP+customer%2C+answer+today',
      },
    ]);
    expect(result).toStrictEqual(assignment);
  });

  it('addNote posts the note and resolves to the Note', async () => {
    const note = {
      Id: 'eat000000000003',
      Created: '2026-12-07 10:05:00',
      CreatedBy: '00A000000000001',
      IsVisible: true,
      ItemId: 'eit000000000001',
      ObjectType: 'Note',
      Data: {
        Id: 'ean000000000003',
        Created: '2026-12-07 10:05:00',
        AuditTrailId: 'eat000000000003',
        Modified: '2026-12-07 10:05:00',
        Message: 'Escalated to support',
        AdditionalData: { Mentions: [] },
        IsDeleted: false,
      },
    };
    const api = createFakeApi([{ Result: true, Note: note }]);

    const result = await api.client.inbox.conversations.addNote(
      'eit000000000001',
      'Escalated to support',
    );

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/eit000000000001/note`, body: 'note=Escalated+to+support' },
    ]);
    expect(result).toStrictEqual(note);
  });

  it('updateTags posts the tag names as a list and resolves to the Tags the conversation has now', async () => {
    const api = createFakeApi([{ Result: true, Tags: itemTags('Support', 'VIP') }]);

    const result = await api.client.inbox.conversations.updateTags('eit000000000001', [
      'Support',
      'VIP',
    ]);

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/eit000000000001/tag`,
        body: 'tags%5B%5D=Support&tags%5B%5D=VIP',
      },
    ]);
    expect(result).toStrictEqual(itemTags('Support', 'VIP'));
  });

  it('updateTags with no tags posts an empty form, which the API reads as no tags', async () => {
    const api = createFakeApi([{ Result: true, Tags: [] }]);

    const result = await api.client.inbox.conversations.updateTags('eit000000000001', []);

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/eit000000000001/tag`, body: '' },
    ]);
    expect(result).toStrictEqual([]);
  });

  it('reply posts the message, profile and parent comment and resolves to undefined', async () => {
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.inbox.conversations.reply('eit000000000001', {
      message: 'Thanks! The recording is on our blog.',
      credential_id: '003000000000001',
      parent_comment_id: 'eap000000000007',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/eit000000000001/reply`,
        body: 'message=Thanks%21+The+recording+is+on+our+blog.&credential_id=003000000000001&parent_comment_id=eap000000000007',
      },
    ]);
    expect(result).toBeUndefined();
  });

  it('createSalesforceCase posts the case fields and resolves to undefined', async () => {
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.inbox.conversations.createSalesforceCase('eit000000000001', {
      integration_id: '014000000000001',
      case_owner: '005Hs00000A1b2C',
      contact_id: '003Hs00000D4e5F',
      case_description: 'Asked for the webinar recording',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/eit000000000001/create-case`,
        body: 'integration_id=014000000000001&case_owner=005Hs00000A1b2C&contact_id=003Hs00000D4e5F&case_description=Asked+for+the+webinar+recording',
      },
    ]);
    expect(result).toBeUndefined();
  });
});

describe('conversations.getTimeline at the fetch boundary', () => {
  const timeline = {
    Content: { TotalCount: 0, Replies: [], Profiles: [] },
    AuditTrail: [
      {
        Id: 'eat000000000001',
        Created: '2026-12-07 10:02:44',
        CreatedBy: '00A000000000001',
        IsVisible: true,
        ItemId: 'eit000000000001',
        ObjectType: 'Note',
        Data: {
          Id: 'ean000000000001',
          Created: '2026-12-07 10:02:44',
          AuditTrailId: 'eat000000000001',
          Modified: '2026-12-07 10:02:44',
          Message: 'Customer asked for the webinar recording',
          AdditionalData: null,
          IsDeleted: false,
        },
      },
    ],
  };

  const emptyTimeline = { Content: { Conversation: null }, AuditTrail: [] };

  it.each([
    ['a note on a post', timeline],
    ['no content', emptyTimeline],
  ])('returns the Timeline object (%s)', async (_case, body) => {
    const api = createFakeApi([{ Result: true, Timeline: body }]);

    const result = await api.client.inbox.conversations.getTimeline('eit000000000001', {
      last_loaded_id: 'eat000000000009',
    });

    expect(api.requests[0]).toMatchObject({
      method: 'GET',
      url: 'https://api.oktopost.com/v2/conversation/eit000000000001/timeline?last_loaded_id=eat000000000009',
    });
    expect(result).toEqual(body);
    expectTypeOf(result).toEqualTypeOf<ConversationTimeline>();
  });
});

describe('conversations.list at the fetch boundary', () => {
  it('sends the language filter as the comma list the API splits', async () => {
    // `und` is for conversations with no detected language.
    const api = createFakeApi([{ Result: true, Conversations: { Total: 0, Items: [] } }]);

    const result = await api.client.inbox.conversations.list({
      status: 'open',
      language: 'en,und',
    });

    expect(api.requests[0].method).toBe('GET');
    expect(api.requests[0].url).toBe(
      'https://api.oktopost.com/v2/conversation?status=open&language=en%2Cund',
    );
    expect(result).toEqual({ Items: [], Total: 0 });
  });
});

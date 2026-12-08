import { describe, it, expect, expectTypeOf } from 'vitest';
import { ConversationsResource } from '../../../../src/resources/inbox/conversations.js';
import type { ConversationTimeline } from '../../../../src/types/inbox.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('ConversationsResource', () => {
  it('list calls GET /conversation and unwraps the nested envelope', async () => {
    const http = createMockHttpClient();
    const conversations = new ConversationsResource(http);
    const items = [{ Id: 'eit1', Status: 'open', ItemType: 'Post' }];
    (http.get as any).mockResolvedValue({
      Result: true,
      Conversations: { Total: 42, Items: items },
    });

    const result = await conversations.list({ status: 'open', type: 'Post,Mention', _count: 50 });

    expect(http.get).toHaveBeenCalledWith('/conversation', {
      status: 'open',
      type: 'Post,Mention',
      _count: 50,
    });
    expect(result).toEqual({ Items: items, Total: 42 });
  });

  it('list works without params', async () => {
    const http = createMockHttpClient();
    const conversations = new ConversationsResource(http);
    (http.get as any).mockResolvedValue({
      Result: true,
      Conversations: { Total: 0, Items: [] },
    });

    const result = await conversations.list();

    expect(http.get).toHaveBeenCalledWith('/conversation', undefined);
    expect(result).toEqual({ Items: [], Total: 0 });
  });

  it('get calls GET /conversation/:id and returns Conversation', async () => {
    const http = createMockHttpClient();
    const conversations = new ConversationsResource(http);
    // ConversationController.php:160-161 sets Tags to engagement Tag objects (Tag.php:24-28).
    const conversation = {
      Id: 'eit1',
      Tags: [
        {
          Id: 'etg1',
          Created: '2026-11-01 09:00:00',
          Modified: '2026-11-01 09:00:00',
          InboxId: 'ein1',
          Value: 'Support',
        },
      ],
    };
    (http.get as any).mockResolvedValue({ Result: true, Conversation: conversation });

    const result = await conversations.get('eit1');

    expect(http.get).toHaveBeenCalledWith('/conversation/eit1');
    expect(result).toEqual(conversation);
  });

  it('updateStatus calls POST /conversation/:id with status', async () => {
    const http = createMockHttpClient();
    const conversations = new ConversationsResource(http);
    (http.post as any).mockResolvedValue({ Result: true });

    const result = await conversations.updateStatus('eit1', 'closed');

    expect(http.post).toHaveBeenCalledWith('/conversation/eit1', { status: 'closed' });
    expect(result).toEqual({ Result: true });
  });

  it('assign calls POST /conversation/:id/assign and returns Assignment', async () => {
    const http = createMockHttpClient();
    const conversations = new ConversationsResource(http);
    // ConversationAssignController.php:57-64 answers an AssignResult (AssignResult.php:20-23).
    const assignment = { Ids: ['eit1'], AssigneeId: '00A2' };
    (http.post as any).mockResolvedValue({ Result: true, Assignment: assignment });

    const result = await conversations.assign('eit1', {
      assignee_id: '00A2',
      note: 'VIP',
    });

    expect(http.post).toHaveBeenCalledWith('/conversation/eit1/assign', {
      assignee_id: '00A2',
      note: 'VIP',
    });
    expect(result).toEqual(assignment);
  });

  it('addNote calls POST /conversation/:id/note and returns Note', async () => {
    const http = createMockHttpClient();
    const conversations = new ConversationsResource(http);
    // ConversationNoteController.php:59 answers the note's AuditTrail (AuditTrail.php:29-35,
    // LogNote.php:23-26).
    const note = {
      Id: 'eat3',
      Created: '2026-12-01 09:00:00',
      CreatedBy: '00A1',
      IsVisible: true,
      ItemId: 'eit1',
      ObjectType: 'Note',
      Data: {
        Id: 'eln3',
        Created: '2026-12-01 09:00:00',
        Modified: '2026-12-01 09:00:00',
        AuditTrailId: 'eat3',
        Message: 'Escalated',
        AdditionalData: { Mentions: [] },
        IsDeleted: false,
      },
    };
    (http.post as any).mockResolvedValue({ Result: true, Note: note });

    const result = await conversations.addNote('eit1', 'Escalated');

    expect(http.post).toHaveBeenCalledWith('/conversation/eit1/note', { note: 'Escalated' });
    expect(result).toEqual(note);
  });

  it('updateTags calls POST /conversation/:id/tag and returns Tags', async () => {
    const http = createMockHttpClient();
    const conversations = new ConversationsResource(http);
    // ConversationItemTagController.php:43-45: the item's tags after the update (Tag.php:24-28).
    const tags = ['Support', 'VIP'].map((Value, index) => ({
      Id: `etg${index + 1}`,
      Created: '2026-11-01 09:00:00',
      Modified: '2026-11-01 09:00:00',
      InboxId: 'ein1',
      Value,
    }));
    (http.post as any).mockResolvedValue({ Result: true, Tags: tags });

    const result = await conversations.updateTags('eit1', ['Support', 'VIP']);

    expect(http.post).toHaveBeenCalledWith('/conversation/eit1/tag', {
      tags: ['Support', 'VIP'],
    });
    expect(result).toEqual(tags);
  });

  it('reply calls POST /conversation/:id/reply', async () => {
    const http = createMockHttpClient();
    const conversations = new ConversationsResource(http);
    (http.post as any).mockResolvedValue({ Result: true });

    const result = await conversations.reply('eit1', {
      message: 'Thanks!',
      parent_comment_id: 'eit3',
    });

    expect(http.post).toHaveBeenCalledWith('/conversation/eit1/reply', {
      message: 'Thanks!',
      parent_comment_id: 'eit3',
    });
    expect(result).toEqual({ Result: true });
  });

  it('createSalesforceCase calls POST /conversation/:id/create-case', async () => {
    const http = createMockHttpClient();
    const conversations = new ConversationsResource(http);
    (http.post as any).mockResolvedValue({ Result: true });

    const result = await conversations.createSalesforceCase('eit1', {
      integration_id: 'sfint1',
      case_owner: '005',
    });

    expect(http.post).toHaveBeenCalledWith('/conversation/eit1/create-case', {
      integration_id: 'sfint1',
      case_owner: '005',
    });
    expect(result).toEqual({ Result: true });
  });
});

describe('conversations.getTimeline at the fetch boundary', () => {
  // ConversationTimelineController.php:63 answers json('Timeline', Mapper::getArrayFor($timeline)),
  // one TimelineContent (engagement/src/Engagement/TimelineContent.php:21-24). This Content is a
  // post with no comments yet (ItemContent/PostCommentsThreads.php); the event is an AuditTrail
  // (AuditTrail.php:28-36) carrying a LogNote (Log/LogNote.php, AbstractLog.php).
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

  // ItemModule.php:668: a later page with no content returns TimelineContent's defaults.
  const emptyTimeline = { Content: null, AuditTrail: [] };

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
    // ConversationController.php:95-110 splits language on commas and refuses an unknown code;
    // `und` is a known one (LanguageCode.php:213). indexAction answers Conversations with Total and
    // the mapped Items (:166-173), none here.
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

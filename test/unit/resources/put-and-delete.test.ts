import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../src/client.js';
import { createFakeApi } from '../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

// Oktopost-App library/Oktopost/Web/JsonResponse.php success(), the answer of these delete actions.
const SUCCESS = { Result: true };

// CredentialController::putAction and ::deleteAction answer ['Credential' => CredentialMapper::map()],
// with no Teams key for an account without teams. NativePostsEnabled is the bool getBoolean() returns.
const credential = {
  Id: '003000000000001',
  Created: '2024-03-04 10:15:00',
  Name: 'Oktopost',
  DisplayName: 'Oktopost EMEA',
  Status: 'valid',
  Network: 'LinkedIn',
  ImageLink: 'https://media.licdn.com/dms/image/oktopost.png',
  NetworkUsername: 'oktopost',
  NetworkAccountId: '2414183',
  NativePostsEnabled: true,
};

// CustomCalendarEventsController::putAction answers ['Item' => Narrow::toArray(CustomEventData)].
const customEvent = {
  ID: '0ce000000000001',
  Title: 'Launch week',
  Description: 'Press release, webinar & customer story',
  Color: '#19D1A3',
  StartDateTime: '2026-08-03 09:00:00',
  EndDateTime: '2026-08-07 18:00:00',
  Campaigns: [],
};

// WorkflowItemNoteController::putAction answers ['Notes' => [Mapper::getArrayFor($note)]], App\Objects\Note.
const note = {
  Id: '0nt000000000001',
  Created: '2026-12-07 09:30:00',
  Modified: '2026-12-07 09:30:00',
  AccountId: '001000000000001',
  UserId: '00A000000000001',
  Status: 'active',
  EntityId: '005000000000001',
  Text: 'Please shorten the headline',
  AdditionalData: { Mentions: [] },
};

interface Case {
  name: string;
  call: (client: Oktopost) => Promise<unknown>;
  method: 'POST' | 'PUT' | 'DELETE';
  url: string;
  body?: string;
  reply?: object;
  returns?: unknown;
}

const cases: Case[] = [
  {
    name: 'account.cnames.delete',
    call: (c) => c.account.cnames.delete('0dn000000000001'),
    method: 'DELETE',
    url: `${API}/cname/0dn000000000001`,
  },
  {
    name: 'account.socialProfiles.update',
    call: (c) =>
      c.account.socialProfiles.update('003000000000001', {
        displayName: 'Oktopost EMEA',
        nativePostsEnabled: 1,
      }),
    method: 'POST',
    url: `${API}/credential/003000000000001`,
    body: 'displayName=Oktopost+EMEA&nativePostsEnabled=1',
    reply: { Result: true, Credential: credential },
    returns: credential,
  },
  {
    name: 'account.socialProfiles.delete',
    call: (c) => c.account.socialProfiles.delete('003000000000001'),
    method: 'DELETE',
    url: `${API}/credential/003000000000001`,
    reply: { Result: true, Credential: credential },
  },
  {
    name: 'account.teamEntities.remove',
    call: (c) =>
      c.account.teamEntities.remove('002000000000001', {
        teamIds: '025000000000001,025000000000002',
      }),
    method: 'DELETE',
    url: `${API}/team-entity/002000000000001?teamIds=025000000000001%2C025000000000002`,
  },
  {
    name: 'account.teams.delete',
    call: (c) => c.account.teams.delete('025000000000001'),
    method: 'DELETE',
    url: `${API}/team/025000000000001`,
  },
  {
    name: 'account.users.delete',
    call: (c) => c.account.users.delete('00A000000000001'),
    method: 'DELETE',
    url: `${API}/user/00A000000000001`,
  },
  {
    name: 'advocacy.advocates.delete',
    call: (c) => c.advocacy.advocates.delete('00A000000000002', 'BRD000000000001'),
    method: 'DELETE',
    url: `${API}/advocate/00A000000000002?boardId=BRD000000000001`,
  },
  {
    name: 'advocacy.boardMessages.remove',
    call: (c) =>
      c.advocacy.boardMessages.remove({ boardId: 'BRD000000000001', messageId: '005000000000001' }),
    method: 'DELETE',
    url: `${API}/board-message?boardId=BRD000000000001&messageId=005000000000001`,
  },
  {
    name: 'advocacy.stories.delete',
    call: (c) => c.advocacy.stories.delete('0AS000000000001'),
    method: 'DELETE',
    url: `${API}/story/0AS000000000001`,
  },
  {
    name: 'advocacy.topics.delete',
    call: (c) => c.advocacy.topics.delete('TPC000000000001'),
    method: 'DELETE',
    url: `${API}/board-topic/TPC000000000001`,
  },
  {
    name: 'approvals.workflowItemNotes.create',
    call: (c) =>
      c.approvals.workflowItemNotes.create('005000000000001', 'Please shorten the headline'),
    method: 'POST',
    url: `${API}/workflow-item-note/005000000000001`,
    body: 'note=Please+shorten+the+headline',
    reply: { Result: true, Notes: [note] },
  },
  {
    name: 'approvals.workflowItems.delete',
    call: (c) => c.approvals.workflowItems.delete('005000000000001'),
    method: 'DELETE',
    url: `${API}/workflow-item/005000000000001`,
  },
  {
    name: 'events.webhooks.delete',
    call: (c) => c.events.webhooks.delete('0WA000000000001'),
    method: 'DELETE',
    url: `${API}/webhook/0WA000000000001`,
  },
  {
    name: 'inbox.conversationTags.delete',
    call: (c) => c.inbox.conversationTags.delete('etg000000000001'),
    method: 'DELETE',
    url: `${API}/conversation-tag/etg000000000001`,
  },
  {
    name: 'leads.activities.delete',
    call: (c) => c.leads.activities.delete('act000000000001', '0ld000000000001'),
    method: 'DELETE',
    url: `${API}/lead-activity/act000000000001?leadId=0ld000000000001`,
  },
  {
    name: 'leads.leads.delete',
    call: (c) => c.leads.leads.delete('0ld000000000001'),
    method: 'DELETE',
    url: `${API}/lead/0ld000000000001`,
  },
  {
    name: 'media.folders.delete',
    call: (c) => c.media.folders.delete('035000000000001'),
    method: 'DELETE',
    url: `${API}/media-folder/035000000000001`,
  },
  {
    name: 'media.media.delete',
    call: (c) => c.media.media.delete('026000000000001'),
    method: 'DELETE',
    url: `${API}/media/026000000000001`,
  },
  {
    name: 'publishing.calendar.customEvents.update',
    call: (c) =>
      c.publishing.calendar.customEvents.update({
        id: '0ce000000000001',
        title: 'Launch week',
        description: 'Press release, webinar & customer story',
      }),
    method: 'PUT',
    url: `${API}/calendar/custom-events`,
    body: 'id=0ce000000000001&title=Launch+week&description=Press+release%2C+webinar+%26+customer+story',
    reply: { Result: true, Item: customEvent },
    returns: customEvent,
  },
  {
    name: 'publishing.calendar.customEvents.delete',
    call: (c) => c.publishing.calendar.customEvents.delete('0ce000000000001'),
    method: 'DELETE',
    url: `${API}/calendar/custom-events?id=0ce000000000001`,
  },
  {
    name: 'publishing.campaigns.delete',
    call: (c) => c.publishing.campaigns.delete('002000000000001'),
    method: 'DELETE',
    url: `${API}/campaign/002000000000001`,
  },
  {
    name: 'publishing.messages.delete',
    call: (c) => c.publishing.messages.delete('005000000000001'),
    method: 'DELETE',
    url: `${API}/message/005000000000001`,
  },
  {
    name: 'publishing.posts.delete',
    call: (c) => c.publishing.posts.delete('004000000000001'),
    method: 'DELETE',
    url: `${API}/post/004000000000001`,
  },
  {
    name: 'publishing.tags.delete',
    call: (c) => c.publishing.tags.delete('00E000000000001'),
    method: 'DELETE',
    url: `${API}/tag/00E000000000001`,
  },
  {
    name: 'streams.tabs.delete',
    call: (c) => c.streams.tabs.delete('018000000000001'),
    method: 'DELETE',
    url: `${API}/stream-tab/018000000000001`,
  },
  {
    name: 'streams.streams.delete',
    call: (c) => c.streams.streams.delete('00F000000000001'),
    method: 'DELETE',
    url: `${API}/stream/00F000000000001`,
  },
];

describe('updates and deletes send their parameters where the API reads them', () => {
  it.each(cases)('$name', async ({ call, method, url, body, reply = SUCCESS, returns }) => {
    const { client, requests } = createFakeApi([reply]);

    const result = await call(client);

    expect(requests).toMatchObject([{ method, url, body }]);
    expect(requests[0].headers['content-type']).toBe(
      body === undefined ? undefined : 'application/x-www-form-urlencoded',
    );
    expect(result).toEqual(returns ?? reply);
  });

  it('approvals.workflowItemNotes.create keeps an item id with slashes inside its path segment', async () => {
    const { client, requests } = createFakeApi([{ Result: true, Notes: [note] }]);

    await client.approvals.workflowItemNotes.create(
      '005000000000001/../../workflow-item/005000000000002',
      'Please shorten the headline',
    );

    expect(requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/workflow-item-note/005000000000001%2F..%2F..%2Fworkflow-item%2F005000000000002`,
      },
    ]);
  });
});

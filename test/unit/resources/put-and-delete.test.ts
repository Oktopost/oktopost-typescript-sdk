import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../src/client.js';
import { createFakeApi } from '../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

// Oktopost-App library/Oktopost/Web/JsonResponse.php success(), the answer of these delete actions.
const SUCCESS = { Result: true };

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

interface Case {
  name: string;
  call: (client: Oktopost) => Promise<unknown>;
  method: 'PUT' | 'DELETE';
  url: string;
  body?: string;
  reply?: object;
  returns?: unknown;
}

const cases: Case[] = [
  {
    name: 'advocacy.advocates.delete',
    call: (c) => c.advocacy.advocates.delete('00A000000000002', 'BRD000000000001'),
    method: 'DELETE',
    url: `${API}/advocate/00A000000000002?boardId=BRD000000000001`,
  },
  {
    name: 'advocacy.boardMessages.delete',
    call: (c) =>
      c.advocacy.boardMessages.delete({ boardId: 'BRD000000000001', messageId: '005000000000001' }),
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
    name: 'approvals.workflowItems.delete',
    call: (c) => c.approvals.workflowItems.delete('005000000000001'),
    method: 'DELETE',
    url: `${API}/workflow-item/005000000000001`,
  },
  {
    name: 'inbox.conversationTags.delete',
    call: (c) => c.inbox.conversationTags.delete('etg000000000001'),
    method: 'DELETE',
    url: `${API}/conversation-tag/etg000000000001`,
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
    call: (c) => c.publishing.tags.delete('0AF000000000001'),
    method: 'DELETE',
    url: `${API}/tag/0AF000000000001`,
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
    expect(result).toEqual(returns);
  });
});

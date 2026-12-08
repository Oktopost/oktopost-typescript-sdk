import { describe, it, expect } from 'vitest';
import {
  CalendarResource,
  CalendarCustomEventsResource,
} from '../../../../src/resources/publishing/calendar.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('CalendarResource', () => {
  it('get calls POST /calendar with params', async () => {
    const http = createMockHttpClient();
    const calendar = new CalendarResource(http);
    const mockResponse = {
      Result: true,
      Campaigns: { '002abc': { Color: '#ff0000', Id: '002abc', Name: 'Test', Status: 'active' } },
      Credentials: {},
      Media: [],
      Messages: {},
      Posts: {},
      CustomEvents: [],
    };
    (http.post as any).mockResolvedValue(mockResponse);

    const params = { fromDate: '2024-01-01', toDate: '2024-01-31' };
    const result = await calendar.get(params);

    expect(http.post).toHaveBeenCalledWith('/calendar', {
      fromDate: '2024-01-01',
      toDate: '2024-01-31',
    });
    const callArg = (http.post as any).mock.calls[0][1];
    expect('filters' in callArg).toBe(false);
    expect(result).toEqual(mockResponse);
  });

  it('get passes filters', async () => {
    const http = createMockHttpClient();
    const calendar = new CalendarResource(http);
    (http.post as any).mockResolvedValue({ Result: true, Campaigns: {}, Credentials: {}, Media: [], Messages: {}, Posts: {}, CustomEvents: [] });

    const filters = { campaigns: ['002abc'], networks: ['Twitter'] };
    const params = {
      fromDate: '2024-01-01',
      toDate: '2024-01-31',
      filters,
    };
    await calendar.get(params);

    const callArg = (http.post as any).mock.calls[0][1];
    expect(callArg.fromDate).toBe('2024-01-01');
    expect(callArg.toDate).toBe('2024-01-31');
    expect(typeof callArg.filters).toBe('string');
    expect(JSON.parse(callArg.filters)).toEqual(filters);
  });

  it('exposes a customEvents sub-resource', () => {
    const http = createMockHttpClient();
    const calendar = new CalendarResource(http);
    expect(calendar.customEvents).toBeInstanceOf(CalendarCustomEventsResource);
  });
});

describe('CalendarCustomEventsResource', () => {
  it('get calls GET /calendar/custom-events?id= and returns Item', async () => {
    const http = createMockHttpClient();
    const events = new CalendarCustomEventsResource(http);
    const mockEvent = { ID: '0CE1', Title: 'Launch' };
    (http.get as any).mockResolvedValue({ Result: true, Item: mockEvent });

    const result = await events.get('0CE1');

    expect(http.get).toHaveBeenCalledWith('/calendar/custom-events', { id: '0CE1' });
    expect(result).toEqual({ ...mockEvent, Description: '', Campaigns: [] });
  });

  it('create calls POST /calendar/custom-events and returns Item', async () => {
    const http = createMockHttpClient();
    const events = new CalendarCustomEventsResource(http);
    const mockEvent = { ID: '0CE2', Title: 'Launch' };
    (http.post as any).mockResolvedValue({ Result: true, Item: mockEvent });

    const params = { title: 'Launch', startDate: 1786352400 };
    const result = await events.create(params);

    expect(http.post).toHaveBeenCalledWith('/calendar/custom-events', params);
    expect(result).toEqual({ ...mockEvent, Description: '', Campaigns: [] });
  });

  it('update calls PUT /calendar/custom-events with id in body and returns Item', async () => {
    const http = createMockHttpClient();
    const events = new CalendarCustomEventsResource(http);
    const mockEvent = { ID: '0CE1', Title: 'Updated' };
    (http.request as any).mockResolvedValue({ Result: true, Item: mockEvent });

    const params = { id: '0CE1', title: 'Updated' };
    const result = await events.update(params);

    expect(http.request).toHaveBeenCalledWith('PUT', '/calendar/custom-events', { body: params });
    expect(result).toEqual({ ...mockEvent, Description: '', Campaigns: [] });
  });

  it('update forwards an empty string for campaignIds: [] to clear campaigns', async () => {
    const http = createMockHttpClient();
    const events = new CalendarCustomEventsResource(http);
    (http.request as any).mockResolvedValue({ Result: true, Item: { ID: '0CE1' } });

    await events.update({ id: '0CE1', campaignIds: [] });

    expect(http.request).toHaveBeenCalledWith('PUT', '/calendar/custom-events', {
      body: { id: '0CE1', campaignIds: '' },
    });
  });

  it('update omits campaignIds entirely when undefined', async () => {
    const http = createMockHttpClient();
    const events = new CalendarCustomEventsResource(http);
    (http.request as any).mockResolvedValue({ Result: true, Item: { ID: '0CE1' } });

    await events.update({ id: '0CE1', title: 'Updated' });

    const { body } = (http.request as any).mock.calls[0][2];
    expect('campaignIds' in body).toBe(false);
  });

  it('delete calls DELETE /calendar/custom-events with id', async () => {
    const http = createMockHttpClient();
    const events = new CalendarCustomEventsResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await events.delete('0CE1');

    expect(http.delete).toHaveBeenCalledWith('/calendar/custom-events', { id: '0CE1' });
    expect(result.Result).toBe(true);
  });
});

describe('calendar.customEvents.list at the fetch boundary', () => {
  // CustomCalendarEventsController.php:248 answers Items => Narrow::toArray($events): the events keyed
  // by ID in the query's order (CustomEventsModule.php:303-313), with empty fields such as
  // Description '' and Campaigns [] dropped. Each campaign is Campaign::getRelevantFields()
  // (library/Oktopost/Campaign.php:837-846); CustomEventsModule::save stores whole days.
  const retro = {
    ID: '0CE000000000003',
    Title: 'Quarter retro',
    Color: '#9b59b6',
    StartDateTime: '2026-09-28 00:00:00',
    EndDateTime: '2026-09-28 23:59:59',
  };
  const launch = {
    ID: '0CE000000000001',
    Title: 'Product launch',
    Description: 'Launch the new product website',
    Color: '#3492bf',
    StartDateTime: '2026-08-10 00:00:00',
    EndDateTime: '2026-08-14 23:59:59',
    Campaigns: [
      {
        Id: '002000000000001',
        Name: 'Product Launch',
        Url: 'https://www.oktopost.com/launch',
        Color: '#3492bf',
        Status: 'active',
      },
    ],
  };
  const review = {
    ID: '0CE000000000002',
    Title: 'Campaign review',
    Description: 'First week of campaign performance',
    Color: '#19d1a3',
    StartDateTime: '2026-08-17 00:00:00',
    EndDateTime: '2026-08-17 23:59:59',
  };

  it('returns the events as an array in the order the API keyed them', async () => {
    const api = createFakeApi([
      {
        Result: true,
        Items: { [retro.ID]: retro, [launch.ID]: launch, [review.ID]: review },
        Total: 3,
      },
    ]);

    const page = await api.client.publishing.calendar.customEvents.list({
      campaignIds: ['002000000000001'],
      _count: 25,
    });

    expect(api.requests[0]).toMatchObject({
      method: 'GET',
      url: 'https://api.oktopost.com/v2/calendar/custom-events?campaignIds%5B%5D=002000000000001&_count=25',
    });
    expect(page).toEqual({
      Result: true,
      Items: [{ ...retro, Description: '', Campaigns: [] }, launch, { ...review, Campaigns: [] }],
      Total: 3,
    });
  });

  it('returns an empty array when no event matches', async () => {
    // CustomCalendarEventsController.php:246 sends a literal [] for no events.
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    const page = await api.client.publishing.calendar.customEvents.list();

    expect(page).toEqual({ Result: true, Items: [], Total: 0 });
  });
});

describe('calendar.customEvents single events at the fetch boundary', () => {
  // get, create and update answer Item => Narrow::toArray($event) (CustomCalendarEventsController.php
  // :216,310,364), which drops empty values at every depth: an event without a description or
  // campaigns has neither key, and a campaign without a URL or a color (Campaign::getRelevantFields,
  // Campaign.php:837-846; Color defaults to '', 01_Stracture.sql:1059) has no Url or Color.
  const bare = {
    ID: '0CE000000000004',
    Title: 'Office closed',
    Color: '#e74c3c',
    StartDateTime: '2026-12-25 00:00:00',
    EndDateTime: '2026-12-25 23:59:59',
  };
  const withCampaign = {
    ...bare,
    Description: 'Holiday',
    Campaigns: [
      { Id: '002000000000002', Name: 'Holidays', Color: '#e74c3c', Status: 'active' },
      { Id: '002000000000003', Name: 'Legacy', Url: 'https://example.com/legacy', Status: 'active' },
    ],
  };
  const filled = { ...bare, Description: '', Campaigns: [] };

  it('get fills the description and campaigns an event without them comes without', async () => {
    const api = createFakeApi([{ Result: true, Item: bare }]);

    const event = await api.client.publishing.calendar.customEvents.get(bare.ID);

    expect(event).toEqual(filled);
    expect(event.Campaigns.map((campaign) => campaign.Id)).toEqual([]);
  });

  it('create fills the URL or color a campaign without one comes without', async () => {
    const api = createFakeApi([{ Result: true, Item: withCampaign }]);

    const event = await api.client.publishing.calendar.customEvents.create({
      title: 'Office closed',
      description: 'Holiday',
      startDate: 1798156800,
      campaignIds: ['002000000000002', '002000000000003'],
    });

    expect(event).toEqual({
      ...withCampaign,
      Campaigns: [
        { ...withCampaign.Campaigns[0], Url: '' },
        { ...withCampaign.Campaigns[1], Color: '' },
      ],
    });
  });

  it('update fills the campaigns of an event whose campaigns were cleared', async () => {
    const api = createFakeApi([{ Result: true, Item: bare }]);

    const event = await api.client.publishing.calendar.customEvents.update({
      id: bare.ID,
      campaignIds: [],
    });

    expect(event).toEqual(filled);
  });
});

describe('calendar.get at the fetch boundary', () => {
  const API = 'https://api.oktopost.com/v2';
  // CalendarController.php:83-85 answers ObjectsCollection::toArray(): every collection, empty when
  // no post matches (ObjectsCollection.php:25-38).
  const nothing = {
    Result: true,
    Posts: [],
    Messages: [],
    FirstComments: [],
    Media: [],
    Campaigns: [],
    Credentials: [],
    Postlogs: [],
    CommentLogs: [],
    CustomEvents: [],
  };

  it('sends the filters as the JSON text the docs example posts', async () => {
    const api = createFakeApi([nothing]);

    const result = await api.client.publishing.calendar.get({
      fromDate: '2018-02-01',
      toDate: '2018-02-20',
      filters: { campaigns: ['002000000000001'] },
    });

    expect(api.requests[0].method).toBe('POST');
    expect(api.requests[0].url).toBe(`${API}/calendar`);
    expect([...new URLSearchParams(api.requests[0].body)]).toEqual([
      ['fromDate', '2018-02-01'],
      ['toDate', '2018-02-20'],
      ['filters', '{"campaigns":["002000000000001"]}'],
    ]);
    expect(result).toEqual(nothing);
  });

  it('sends the tag, team, first comment, promotion and archive filters under the names the API reads', async () => {
    // CalendarController.php:18-39 reads campaignTags, messageTags and teams as id lists,
    // hasFirstComment as true/false/absent, promotion as a list and showArchived as a flag. Tags are
    // 0AF ids and teams 025 ids (ObjectIds.php:125,161).
    const api = createFakeApi([nothing]);

    await api.client.publishing.calendar.get({
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
      filters: {
        campaignTags: ['0AF000000000001'],
        messageTags: ['0AF000000000002'],
        teams: ['025000000000001'],
        hasFirstComment: false,
        promotion: ['promoted', 'organic'],
        showArchived: true,
      },
    });

    const filters = new URLSearchParams(api.requests[0].body).get('filters');
    expect(JSON.parse(filters ?? '')).toEqual({
      campaignTags: ['0AF000000000001'],
      messageTags: ['0AF000000000002'],
      teams: ['025000000000001'],
      hasFirstComment: false,
      promotion: ['promoted', 'organic'],
      showArchived: true,
    });
  });
});

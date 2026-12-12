import { describe, it, expect } from 'vitest';
import { OktopostArgumentError } from '../../../../src/http/errors.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

describe('calendar.customEvents.list', () => {
  // CustomCalendarEventsController.php:248 answers Items => Narrow::toArray($events): the events keyed
  // by ID in the query's order (CustomEventsModule.php:303-313), with empty fields such as
  // Description '' and Campaigns [] dropped. Each campaign is Campaign::getRelevantFields()
  // (library/Oktopost/Campaign.php:837-846); CustomEventsModule::save stores whole days. Event ids
  // carry 0ce (AppIds.php:100).
  const retro = {
    ID: '0ce000000000003',
    Title: 'Quarter retro',
    Color: '#9b59b6',
    StartDateTime: '2026-09-28 00:00:00',
    EndDateTime: '2026-09-28 23:59:59',
  };
  const launch = {
    ID: '0ce000000000001',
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
    ID: '0ce000000000002',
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

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/calendar/custom-events?campaignIds%5B%5D=002000000000001&_count=25`,
        body: undefined,
      },
    ]);
    expect(page).toEqual({
      Items: [{ ...retro, Description: '', Campaigns: [] }, launch, { ...review, Campaigns: [] }],
      Total: 3,
    });
  });

  it('returns an empty array when no event matches', async () => {
    // CustomCalendarEventsController.php:246 sends a literal [] for no events.
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    const page = await api.client.publishing.calendar.customEvents.list();

    expect(page).toEqual({ Items: [], Total: 0 });
  });
});

describe('calendar.customEvents single events', () => {
  // get, create and update answer Item => Narrow::toArray($event) (CustomCalendarEventsController.php
  // :216,310,364), which drops empty values at every depth: an event without a description or
  // campaigns has neither key, and a campaign without a URL or a color (Campaign::getRelevantFields,
  // Campaign.php:837-846; Color defaults to '', 01_Stracture.sql:1059) has no Url or Color.
  const bare = {
    ID: '0ce000000000004',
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
      {
        Id: '002000000000003',
        Name: 'Legacy',
        Url: 'https://example.com/legacy',
        Status: 'active',
      },
    ],
  };
  const filled = { ...bare, Description: '', Campaigns: [] };
  const withCampaignFilled = {
    ...withCampaign,
    Campaigns: [
      { ...withCampaign.Campaigns[0], Url: '' },
      { ...withCampaign.Campaigns[1], Color: '' },
    ],
  };

  it('get reads the event its id names, and fills the description and campaigns it comes without', async () => {
    // GET /calendar/custom-events with id reaches getEvent (CustomCalendarEventsController.php
    // :284-290, 200-217).
    const api = createFakeApi([{ Result: true, Item: bare }]);

    const event = await api.client.publishing.calendar.customEvents.get(bare.ID);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/calendar/custom-events?id=0ce000000000004`, body: undefined },
    ]);
    expect(event).toEqual(filled);
  });

  it('create posts the event with its campaigns as the list the API reads, and fills the URL or color a campaign comes without', async () => {
    // CustomCalendarEventsController.php:169-181 reads title, description, startDate and
    // campaignIds with getArray.
    const api = createFakeApi([{ Result: true, Item: withCampaign }]);

    const event = await api.client.publishing.calendar.customEvents.create({
      title: 'Office closed',
      description: 'Holiday',
      startDate: 1798156800,
      campaignIds: ['002000000000002', '002000000000003'],
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/calendar/custom-events`,
        body:
          'title=Office+closed&description=Holiday&startDate=1798156800' +
          '&campaignIds%5B%5D=002000000000002&campaignIds%5B%5D=002000000000003',
      },
    ]);
    expect(event).toEqual(withCampaignFilled);
  });

  // PUT /calendar/custom-events reaches putAction (CustomCalendarEventsController.php:257-282,
  // 313-365), which keeps the stored campaigns only when campaignIds is absent (:355) and reads an
  // empty campaignIds as no campaigns.
  it.each([
    {
      change: 'sends the campaigns as a list',
      campaignIds: ['002000000000002'],
      body: 'campaignIds%5B%5D=002000000000002&id=0ce000000000004',
      reply: withCampaign,
      result: withCampaignFilled,
    },
    {
      change: 'sends an empty campaignIds to clear the campaigns',
      campaignIds: [],
      body: 'campaignIds=&id=0ce000000000004',
      reply: bare,
      result: filled,
    },
    {
      change: 'leaves campaignIds out to keep the stored campaigns',
      campaignIds: undefined,
      body: 'id=0ce000000000004',
      reply: withCampaign,
      result: withCampaignFilled,
    },
  ])('update $change', async ({ campaignIds, body, reply, result }) => {
    const api = createFakeApi([{ Result: true, Item: reply }]);

    const event = await api.client.publishing.calendar.customEvents.update(bare.ID, {
      campaignIds,
    });

    expect(api.requests).toMatchObject([
      { method: 'PUT', url: `${API}/calendar/custom-events`, body },
    ]);
    expect(event).toEqual(result);
  });

  it.each([
    ['an empty id', '', 'an empty string'],
    [
      'the id inside the parameters, as 2.0.0 took it',
      { id: bare.ID, title: 'Launch' },
      'an object',
    ],
  ])('update refuses %s before anything is sent', async (_, id, kind) => {
    const api = createFakeApi([]);

    const error = await api.client.publishing.calendar.customEvents
      .update(id as string, { title: 'Launch' })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostArgumentError);
    expect(error).toMatchObject({
      message: `Cannot send id of PUT /calendar/custom-events: the value is ${kind}: pass a non-empty string, a finite number or a bigint`,
    });
    expect(api.requests).toEqual([]);
  });
});

describe('calendar.get', () => {
  // CalendarController.php:83-85 answers ObjectsCollection::toArray(): every collection, empty when
  // no post matches (ObjectsCollection.php:25-38).
  const nothing = {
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

  it('posts only the dates when there are no filters', async () => {
    // CalendarController.php:51-54 reads fromDate, toDate and filters, which defaults to '{}'.
    const api = createFakeApi([{ Result: true, ...nothing }]);

    const result = await api.client.publishing.calendar.get({
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
    });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/calendar`, body: 'fromDate=2026-12-01&toDate=2026-12-31' },
    ]);
    expect(result).toEqual(nothing);
  });

  it('resolves to every collection as the API fills it: maps by id, and lists of sends and events', async () => {
    // Loader::load (library/Oktopost/Calendar/DAO/Collection/Loader.php:397-437) fills the maps with
    // the columns of Fields/*.php. A post has the API user's time with StartDateTimeUTC beside it
    // (PostsMediatorDAO.php:223-224), an image its thumbnail (Loader.php:368-391), and CustomEvents
    // keeps the fields an event has empty (CalendarFacadeDAO.php:64-67).
    const collections = {
      Posts: {
        '004000000000001': {
          Id: '004000000000001',
          StartDateTime: '2026-12-08 12:00:00',
          Source: 'API',
          Status: 'complete',
          MessageId: '005000000000001',
          CampaignId: '002000000000001',
          ContentSource: '',
          Network: 'LinkedIn',
          TotalCount: 1,
          Clicks: 4,
          Converts: 0,
          ApproveStatus: 'approved',
          ShareAsInstagramStory: null,
          StartDateTimeUTC: '2026-12-08 10:00:00',
          CredentialIds: ['003000000000001'],
          MessageIds: ['005000000000001'],
          FirstCommentId: 'fct000000000001',
        },
      },
      Messages: {
        '005000000000001': {
          Id: '005000000000001',
          Status: 'default',
          Network: 'LinkedIn',
          CampaignId: '002000000000001',
          CreatedBy: '00A000000000001',
          Subject: '',
          ImageUrl: '',
          Description: '',
          LinkTitle: '',
          LinkUrl: '',
          Url: '',
          Clicks: 4,
          Converts: 0,
          IsBoardMessage: 0,
          Message: 'Our new report is out',
          Type: 'image',
          AltTexts: ['The cover of the report'],
          VideoPreview: null,
          MessageLength: 21,
          MediaIds: ['026000000000001'],
        },
      },
      FirstComments: {
        fct000000000001: {
          Id: 'fct000000000001',
          Enabled: 1,
          Network: 'LinkedIn',
          Status: 'complete',
          ScheduledAt: '2026-12-08 10:00:00',
          Text: 'Read the full report',
          CampaignId: null,
          LinkTitle: null,
          LinkUrl: null,
          ImageUrl: null,
          MediaIds: [],
        },
      },
      Media: {
        '026000000000001': {
          Id: '026000000000001',
          Status: 'valid',
          Resource: 'https://media.example.com/report.png',
          Name: 'report.png',
          VideoPreview: null,
          Description: '',
          Type: 'Image',
          StorageId: 'UMD000000000001',
          Thumbnail: 'https://media.example.com/report-thumbnail.png',
        },
      },
      Campaigns: {
        '002000000000001': {
          Id: '002000000000001',
          Name: 'Product launch',
          Status: 'active',
          Color: '#3492bf',
        },
      },
      Credentials: {
        '003000000000001': {
          Id: '003000000000001',
          Name: 'Oktopost',
          DisplayName: 'Oktopost',
          Status: 'valid',
          Network: 'LinkedIn',
          ExpiresOn: '3999-12-31 23:59:59',
          ImageLink: 'https://media.example.com/logo.png',
          IsHidden: 0,
          BoardOnly: 0,
          NetworkAccountId: '2414183',
          NetworkUsername: 'oktopost',
          ParentCredentialId: '',
        },
      },
      Postlogs: [
        {
          Id: '007000000000001',
          CredentialId: '003000000000001',
          PostId: '004000000000001',
          MessageId: '005000000000001',
          Status: 'success',
          RemoteUrl: 'https://www.linkedin.com/feed/update/urn:li:share:7200000000000000001',
          PublishedDate: '2026-12-08 10:00:04',
        },
      ],
      CommentLogs: [
        {
          Id: 'fcl000000000001',
          CommentId: 'fct000000000001',
          PostId: '004000000000001',
          PostlogId: '007000000000001',
          CredentialId: '003000000000001',
          Network: 'LinkedIn',
          Status: 'success',
          RemoteId: 'urn:li:comment:(urn:li:activity:7200000000000000001,7200000000000000002)',
          PublishedDate: '2026-12-08 10:00:09',
        },
      ],
      CustomEvents: [
        {
          ID: '0ce000000000001',
          Title: 'Office closed',
          Description: '',
          Color: '#e74c3c',
          StartDateTime: '2026-12-25 00:00:00',
          EndDateTime: '2026-12-25 23:59:59',
          Campaigns: [],
        },
      ],
    };
    const api = createFakeApi([{ Result: true, ...collections }]);

    const calendar = await api.client.publishing.calendar.get({
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
    });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/calendar`, body: 'fromDate=2026-12-01&toDate=2026-12-31' },
    ]);
    expect(calendar).toStrictEqual(collections);
  });

  it('sends the filters as the JSON text the docs example posts', async () => {
    const api = createFakeApi([{ Result: true, ...nothing }]);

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
    const api = createFakeApi([{ Result: true, ...nothing }]);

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

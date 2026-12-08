import type { Oktopost } from '../../../src/client.js';
import type { CreateIntegrationParams, IntegrationSettings } from '../../../src/types/account.js';
import type { FolderListParams } from '../../../src/types/media.js';
import type {
  CustomCalendarEventListParams,
  MediaListParams,
  MessageListAllParams,
  MessageListParams,
} from '../../../src/types/publishing.js';
import type { StreamListParams } from '../../../src/types/streams.js';
import { collectAll } from '../../../src/pagination/paginator.js';
import { createFakeApi } from '../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

type Row = Record<string, unknown>;

interface PagedList {
  name: string;
  urls: [string, string];
  listAll: (client: Oktopost) => AsyncIterable<unknown>;
  row: (index: number) => Row;
  /** How the endpoint wraps a page; JsonResponse::query() by default. */
  page?: (rows: Row[], total: number) => object;
  /** The item the SDK yields for a row, when it is not the row as sent. */
  item?: (row: Row) => Row;
}

const id = (prefix: string, index: number) => `${prefix}${String(index).padStart(12, '0')}`;

// Each row holds the columns its query selects, cited per case.
const LISTS: PagedList[] = [
  {
    // CnameController.php:44-49, QueryCname.php:21-27 (any _count: its page rules are empty).
    name: 'account.cnames.listAll',
    urls: ['/cname?_page=0&_count=100', '/cname?_page=1&_count=100'],
    listAll: (c) => c.account.cnames.listAll(),
    row: (i) => ({
      Id: id('0CN', i),
      Created: '2026-11-02 09:00:00',
      Modified: '2026-11-02 09:00:00',
      Name: `go${i}.example.com`,
      AccountId: '001000000000001',
    }),
  },
  {
    // ConversionTagController.php:12-18, QueryConversionTags.php:46-67, 86-91.
    name: 'account.conversionTags.listAll',
    urls: [
      '/conversion-tag?_order=tag%2C1&_page=0&_count=100',
      '/conversion-tag?_order=tag%2C1&_page=1&_count=100',
    ],
    listAll: (c) => c.account.conversionTags.listAll({ _order: 'tag,1' }),
    row: (i) => ({
      Id: id('0CT', i),
      Tag: `signup-${i}`,
      Value: '10',
      Status: 'active',
      Conversions: 3,
    }),
  },
  {
    // CredentialController.php:44-60, 87-99; QueryCredentials.php:34-57.
    name: 'account.socialProfiles.listAll',
    urls: [
      '/credential?network=LinkedIn&includeInvalid=1&_page=0&_count=100',
      '/credential?network=LinkedIn&includeInvalid=1&_page=1&_count=100',
    ],
    listAll: (c) => c.account.socialProfiles.listAll({ network: 'LinkedIn', includeInvalid: 1 }),
    row: (i) => ({
      Id: id('003', i),
      Created: '2026-10-01 12:00:00',
      Name: `Oktopost ${i}`,
      DisplayName: `Oktopost ${i}`,
      Status: 'valid',
      Network: 'LinkedIn',
      ImageLink: 'https://media.example.com/logo.png',
      NetworkUsername: `oktopost-${i}`,
      NativePostsEnabled: 1,
    }),
  },
  {
    // CredentialTargetingPresetController.php:50-58 slices every preset at _page * _count.
    name: 'account.socialProfiles.listAllTargetingPresets',
    urls: [
      '/credential/003000000000001/targeting-presets?_page=0&_count=100',
      '/credential/003000000000001/targeting-presets?_page=1&_count=100',
    ],
    listAll: (c) => c.account.socialProfiles.listAllTargetingPresets('003000000000001'),
    row: (i) => ({
      Id: id('0TP', i),
      CredentialId: '003000000000001',
      AccountId: '001000000000001',
      Name: `Preset ${i}`,
      CompanySize: ['B'],
      Industry: [],
      Function: [],
      Seniority: [],
      Geography: ['us'],
      Language: ['en'],
    }),
  },
  {
    // IntegrationController.php:89-102, QueryIntegration.php:31-56, 68-93.
    name: 'account.integrations.listAll',
    urls: [
      '/integration?type=salesforce&_page=0&_count=100',
      '/integration?type=salesforce&_page=1&_count=100',
    ],
    listAll: (c) => c.account.integrations.listAll({ type: 'salesforce' }),
    row: (i) => ({
      Id: id('014', i),
      Created: '2026-06-01 08:00:00',
      Modified: '2026-06-01 08:00:00',
      Status: 'valid',
      State: 'enabled',
      AccountId: '001000000000001',
      Type: 'salesforce',
      Version: 1,
      CnameId: '0CN000000000001',
      SettingsData: {},
    }),
  },
  {
    // StreamController.php:200-213, QueryStream.php:27-53.
    name: 'streams.streams.listAll',
    urls: [
      '/stream?streamTabId=0ML000000000001&_order=position%2C1&_page=0&_count=100',
      '/stream?streamTabId=0ML000000000001&_order=position%2C1&_page=1&_count=100',
    ],
    listAll: (c) =>
      c.streams.streams.listAll({ streamTabId: '0ML000000000001', _order: 'position,1' }),
    row: (i) => ({
      Id: id('0MO', i),
      Created: '2026-09-01 10:00:00',
      Name: `Mentions ${i}`,
      Network: 'Twitter',
      Type: 'mention',
      StreamTabId: '0ML000000000001',
      CredentialId: null,
      Position: i,
    }),
  },
  {
    // StreamTabController.php:40-46, QueryStreamTabs.php:19-41.
    name: 'streams.tabs.listAll',
    urls: ['/stream-tab?_page=0&_count=100', '/stream-tab?_page=1&_count=100'],
    listAll: (c) => c.streams.tabs.listAll(),
    row: (i) => ({
      Id: id('0ML', i),
      Name: `Tab ${i}`,
      Status: 'valid',
      Created: '2026-09-01 10:00:00',
    }),
  },
  {
    // WebhookLogController.php:38-51, QueryWebhookPayloadLogs.php:33-70.
    name: 'events.webhookLog.listAll',
    urls: [
      '/webhook-log/0WH000000000001?_order=created%2C0%7Cid%2C0&_page=0&_count=100',
      '/webhook-log/0WH000000000001?_order=created%2C0%7Cid%2C0&_page=1&_count=100',
    ],
    listAll: (c) => c.events.webhookLog.listAll('0WH000000000001'),
    row: (i) => ({
      Id: id('0WL', i),
      WebhookPayloadId: id('0WP', i),
      WebhookRequestId: '0WR000000000001',
      Created: '2026-12-01 12:00:00',
      ResponseCode: 200,
      ExecutionTime: 120,
      Error: null,
      Payload: `{"Id":"${id('0PO', i)}"}`,
    }),
  },
  {
    // The caller's order comes first; created,0 and id,0 follow (DataQueryParser.php:88-93 adds one
    // ORDER BY per | field).
    name: 'events.webhookLog.listAll after the order the caller gives',
    urls: [
      '/webhook-log/0WH000000000001?_order=responseCode%2C1%7Ccreated%2C0%7Cid%2C0&_page=0&_count=100',
      '/webhook-log/0WH000000000001?_order=responseCode%2C1%7Ccreated%2C0%7Cid%2C0&_page=1&_count=100',
    ],
    listAll: (c) => c.events.webhookLog.listAll('0WH000000000001', { _order: 'responseCode,1' }),
    row: (i) => ({
      Id: id('0WL', i),
      WebhookPayloadId: id('0WP', i),
      WebhookRequestId: '0WR000000000001',
      Created: '2026-12-01 12:00:00',
      ResponseCode: 200,
      ExecutionTime: 120,
      Error: null,
      Payload: `{"Id":"${id('0PO', i)}"}`,
    }),
  },
  {
    // MessageController.php:545-576; QueryMessageAssets.php:19-24, 64-110 selects m.* without
    // Extra and OriginMessageId (trimmed here).
    name: 'publishing.messages.listAll',
    urls: [
      '/message?campaignId=002000000000001&_page=0&_count=100',
      '/message?campaignId=002000000000001&_page=1&_count=100',
    ],
    listAll: (c) => c.publishing.messages.listAll({ campaignId: '002000000000001' }),
    row: (i) => ({
      Id: id('004', i),
      Created: '2026-07-01 09:00:00',
      Modified: '2026-07-01 09:00:00',
      Status: 'valid',
      AccountId: '001000000000001',
      CampaignId: '002000000000001',
      Network: 'LinkedIn',
      Message: `Read part ${i} of the guide`,
      LinkUrl: 'https://example.com/guide',
      AltTexts: null,
    }),
    // The SDK reads the stored alt texts as a list (Message::getAltTexts, Message.php:897-903).
    item: (row) => ({ ...row, AltTexts: [] }),
  },
  {
    // MediaFolderController.php:33-62, MediaFoldersDAO.php:38-44, 218-260.
    name: 'media.folders.listAll',
    urls: [
      '/media-folder?folderId=0MF000000000001&orderBy=name&_page=0&_count=100',
      '/media-folder?folderId=0MF000000000001&orderBy=name&_page=1&_count=100',
    ],
    listAll: (c) =>
      c.media.folders.listAll({ folderId: '0MF000000000001', orderBy: 'name', orderDir: 'desc' }),
    row: (i) => ({
      Id: id('0MF', i + 2),
      Name: `Folder ${i}`,
      FolderId: '0MF000000000001',
      Created: '2026-05-01 00:00:00',
      FilesCount: 0,
    }),
  },
  {
    // CustomCalendarEventsController.php:219-249 keys Items by event ID.
    name: 'publishing.calendar.customEvents.listAll',
    urls: [
      '/calendar/custom-events?_order=startDateTime&_page=0&_count=100',
      '/calendar/custom-events?_order=startDateTime&_page=1&_count=100',
    ],
    listAll: (c) => c.publishing.calendar.customEvents.listAll({ _order: 'startDateTime' }),
    row: (i) => ({
      ID: id('0CE', i),
      Title: `Event ${i}`,
      Description: 'Launch day',
      Color: '#3492bf',
      StartDateTime: '2026-08-10 00:00:00',
      EndDateTime: '2026-08-10 23:59:59',
      Campaigns: [
        {
          Id: '002000000000001',
          Name: 'Launch',
          Url: 'https://example.com/launch',
          Color: '#3492bf',
          Status: 'active',
        },
      ],
    }),
    page: (rows, total) => ({
      Result: true,
      Items: Object.fromEntries(rows.map((row) => [row.ID, row])),
      Total: total,
    }),
  },
];

describe('listAll of every list that pages', () => {
  it.each(LISTS.map((list) => [list.name, list] as const))(
    '%s reads past the first page and stops once it has Total items',
    async (_, { urls, listAll, row, page, item = (sent) => sent }) => {
      const rows = Array.from({ length: 101 }, (_, index) => row(index));
      const wrap =
        page ?? ((items: Row[], total: number) => ({ Result: true, Items: items, Total: total }));
      const api = createFakeApi([wrap(rows.slice(0, 100), 101), wrap(rows.slice(100), 101)]);

      const items = await collectAll(listAll(api.client));

      expect(items).toEqual(rows.map(item));
      expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual(
        urls.map((url) => `GET ${API}${url}`),
      );
    },
  );
});

describe('listAll of a list that pages in one request', () => {
  it('publishing.messages.listAll by ids reads the one page the ids fit in', async () => {
    // MessageController.php:563 takes at most 100 ids, so they fit in one page of 100.
    const rows = ['004000000000001', '004000000000002'].map((Id) => ({
      Id,
      CampaignId: '002000000000001',
      Network: 'Twitter',
      Message: 'Hello',
      AltTexts: null,
    }));
    const api = createFakeApi([{ Result: true, Items: rows, Total: 2 }]);

    const items = await collectAll(
      api.client.publishing.messages.listAll({ ids: '004000000000001,004000000000002' }),
    );

    expect(items).toEqual(rows.map((row) => ({ ...row, AltTexts: [] })));
    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([
      `GET ${API}/message?ids=004000000000001%2C004000000000002&_page=0&_count=100`,
    ]);
  });
});

describe('events.webhookLog.listAll keeps its tie-breakers after the order the caller gives', () => {
  it.each([
    ['created,1', 'created%2C1%7Cid%2C0'],
    ['id,1|created,1', 'id%2C1%7Ccreated%2C1'],
    [
      'executionTime,0|responseCode,1',
      'executionTime%2C0%7CresponseCode%2C1%7Ccreated%2C0%7Cid%2C0',
    ],
  ] as const)('%s', async (order, sent) => {
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    await collectAll(api.client.events.webhookLog.listAll('0WH000000000001', { _order: order }));

    expect(api.requests.map((r) => r.url)).toEqual([
      `${API}/webhook-log/0WH000000000001?_order=${sent}&_page=0&_count=100`,
    ]);
  });
});

const ANSWER = { Result: true, Items: [], Total: 0 };

describe('list sends the paging parameters its controller reads', () => {
  it.each([
    [
      'account.cnames.list',
      (c: Oktopost) => c.account.cnames.list({ _page: 1, _count: 500 }),
      '/cname?_page=1&_count=500',
    ],
    [
      'account.conversionTags.list',
      (c: Oktopost) =>
        c.account.conversionTags.list({ _page: 1, _count: 20, _order: 'status,1|tag,1' }),
      '/conversion-tag?_page=1&_count=20&_order=status%2C1%7Ctag%2C1',
    ],
    [
      'account.socialProfiles.list',
      (c: Oktopost) =>
        c.account.socialProfiles.list({
          network: 'Twitter',
          _page: 2,
          _count: 50,
          _order: 'created,1',
        }),
      '/credential?network=Twitter&_page=2&_count=50&_order=created%2C1',
    ],
    [
      'account.integrations.list',
      (c: Oktopost) =>
        c.account.integrations.list({ type: 'hubspot', _page: 1, _count: 50, _order: 'created,1' }),
      '/integration?type=hubspot&_page=1&_count=50&_order=created%2C1',
    ],
    [
      'streams.streams.list',
      (c: Oktopost) =>
        c.streams.streams.list({
          streamTabId: '0ML000000000001',
          _page: 1,
          _count: 10,
          _order: 'created,0',
        }),
      '/stream?streamTabId=0ML000000000001&_page=1&_count=10&_order=created%2C0',
    ],
    [
      'streams.tabs.list',
      (c: Oktopost) => c.streams.tabs.list({ _page: 1, _count: 10, _order: 'name,1' }),
      '/stream-tab?_page=1&_count=10&_order=name%2C1',
    ],
    [
      'events.webhookLog.list',
      (c: Oktopost) =>
        c.events.webhookLog.list('0WH000000000001', {
          _page: 3,
          _count: 20,
          _order: 'responseCode,0',
        }),
      '/webhook-log/0WH000000000001?_page=3&_count=20&_order=responseCode%2C0',
    ],
    [
      'media.folders.list in ascending order',
      (c: Oktopost) => c.media.folders.list({ orderBy: 'created', orderDir: 'asc', _page: 1 }),
      '/media-folder?orderBy=created&orderDir=asc&_page=1',
    ],
    [
      // MediaFoldersDAO.php:41 sorts ascending for any truthy orderDir, desc included.
      'media.folders.list in descending order, which sends no orderDir',
      (c: Oktopost) => c.media.folders.list({ orderBy: 'name', orderDir: 'desc', _count: 100 }),
      '/media-folder?orderBy=name&_count=100',
    ],
    [
      'media.folders.list with DESC from JavaScript, which sends no orderDir',
      (c: Oktopost) => c.media.folders.list({ orderDir: 'DESC' as 'desc' }),
      '/media-folder',
    ],
    [
      'media.folders.list with ASC from JavaScript, sent as given',
      (c: Oktopost) => c.media.folders.list({ orderDir: 'ASC' as 'asc' }),
      '/media-folder?orderDir=ASC',
    ],
    [
      'advocacy.stories.list',
      (c: Oktopost) =>
        c.advocacy.stories.list({
          boardId: '0BO000000000001',
          _page: 1,
          _count: 100,
          _order: 'shareCount,0',
        }),
      '/story?boardId=0BO000000000001&_page=1&_count=100&_order=shareCount%2C0',
    ],
    [
      'advocacy.topics.list',
      (c: Oktopost) =>
        c.advocacy.topics.list({
          boardId: '0BO000000000001',
          _page: 1,
          _count: 1000,
          _order: 'name,1',
        }),
      '/board-topic?boardId=0BO000000000001&_page=1&_count=1000&_order=name%2C1',
    ],
    [
      // QueryMessageAssets.php:73-75 keys its only filter m.network, which no request can reach.
      'publishing.messages.list',
      (c: Oktopost) => c.publishing.messages.list({ campaignId: '002000000000001', _page: 1 }),
      '/message?campaignId=002000000000001&_page=1',
    ],
  ])('%s', async (_, call, url) => {
    const api = createFakeApi([ANSWER]);

    await call(api.client);

    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([`GET ${API}${url}`]);
  });

  it('streams.streams.list keeps Total', async () => {
    // StreamController::indexAction answers through JsonResponse::query() (StreamController.php:212).
    const stream = {
      Id: '0MO000000000001',
      Created: '2026-09-01 10:00:00',
      Name: 'Mentions',
      Network: 'Twitter',
      Type: 'mention',
      StreamTabId: '0ML000000000001',
      CredentialId: '003000000000001',
      Position: 0,
    };
    const api = createFakeApi([{ Result: true, Items: [stream], Total: 26 }]);

    const page = await api.client.streams.streams.list();

    expect(page).toEqual({ Result: true, Items: [stream], Total: 26 });
  });

  it('types reject the calls the API always refuses', () => {
    // @ts-expect-error - MessageController.php:547-554 answers 400 without campaignId or ids
    const noArguments: Parameters<Oktopost['publishing']['messages']['list']> = [];
    // @ts-expect-error - the same for an empty filter
    const noFilter: MessageListParams = { withTags: 1 };
    // @ts-expect-error - the API never applies network (QueryMessageAssets.php:73-75)
    const byNetwork: MessageListParams = { campaignId: '002000000000001', network: 'LinkedIn' };
    // @ts-expect-error - listAll needs the filter too
    const listAllNoFilter: MessageListAllParams = { withTags: 1 };
    // @ts-expect-error - CustomCalendarEventsController.php:229 refuses a ,0 or ,1 suffix
    const eventOrder: CustomCalendarEventListParams = { _order: 'created,0' };
    // @ts-expect-error - MediaFoldersDAO.php:26-29 orders by created or name only
    const folderOrder: FolderListParams = { orderBy: 'size' };
    // @ts-expect-error - StreamController.php:200-213 never reads position
    const streamPosition: StreamListParams = { position: 1 };
    // @ts-expect-error - QueryMedia.php:18, 112-115 serves 12 for a size outside its list
    const mediaPageSize: MediaListParams = { _count: 20 };
    // @ts-expect-error - IntegrationValidator.php:25-34 refuses a type ApiIntegrationType.php:13-20 lacks
    const proofpoint: CreateIntegrationParams = { type: 'proofpoint', cnameId: '0CN000000000001' };
    // @ts-expect-error - a BOOL setting is cast with (bool), which reads the text "false" as true
    const booleanSetting: IntegrationSettings = { trackSocialClicks: false };

    void [noArguments, noFilter, byNetwork, listAllNoFilter, eventOrder, folderOrder];
    void [streamPosition, mediaPageSize, proofpoint, booleanSetting];
  });
});

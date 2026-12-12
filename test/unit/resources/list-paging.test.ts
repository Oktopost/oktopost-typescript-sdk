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
import { createFakeApi } from '../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

describe('listAll of a list that pages in one request', () => {
  it('publishing.messages.listAll by ids reads the one page the ids fit in', async () => {
    // MessageController.php:563 takes at most 100 ids, so they fit in one page of 100.
    const rows = ['005000000000001', '005000000000002'].map((Id) => ({
      Id,
      CampaignId: '002000000000001',
      Network: 'Twitter',
      Message: 'Hello',
      AltTexts: null,
    }));
    const api = createFakeApi([{ Result: true, Items: rows, Total: 2 }]);

    const items = await Array.fromAsync(
      api.client.publishing.messages.listAll({ ids: '005000000000001,005000000000002' }),
    );

    expect(items).toEqual(rows.map((row) => ({ ...row, AltTexts: [] })));
    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([
      `GET ${API}/message?ids=005000000000001%2C005000000000002&_page=0&_count=100`,
    ]);
  });
});

describe('events.webhookLog.listAll keeps its tie-breakers after the order the caller gives', () => {
  it.each([
    [undefined, 'created%2C0%7Cid%2C0'],
    ['created,1', 'created%2C1%7Cid%2C0'],
    ['id,1|created,1', 'id%2C1%7Ccreated%2C1'],
    [
      'executionTime,0|responseCode,1',
      'executionTime%2C0%7CresponseCode%2C1%7Ccreated%2C0%7Cid%2C0',
    ],
  ] as const)('%s', async (order, sent) => {
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    await Array.fromAsync(
      api.client.events.webhookLog.listAll('0WA000000000001', order && { _order: order }),
    );

    expect(api.requests.map((r) => r.url)).toEqual([
      `${API}/webhook-log/0WA000000000001?_order=${sent}&_page=0&_count=100`,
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
          streamTabId: '018000000000001',
          _page: 1,
          _count: 10,
          _order: 'created,0',
        }),
      '/stream?streamTabId=018000000000001&_page=1&_count=10&_order=created%2C0',
    ],
    [
      'streams.tabs.list',
      (c: Oktopost) => c.streams.tabs.list({ _page: 1, _count: 10, _order: 'name,1' }),
      '/stream-tab?_page=1&_count=10&_order=name%2C1',
    ],
    [
      'events.webhookLog.list',
      (c: Oktopost) =>
        c.events.webhookLog.list('0WA000000000001', {
          _page: 3,
          _count: 20,
          _order: 'responseCode,0',
        }),
      '/webhook-log/0WA000000000001?_page=3&_count=20&_order=responseCode%2C0',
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
          boardId: 'BRD000000000001',
          _page: 1,
          _count: 100,
          _order: 'shareCount,0',
        }),
      '/story?boardId=BRD000000000001&_page=1&_count=100&_order=shareCount%2C0',
    ],
    [
      'advocacy.topics.list',
      (c: Oktopost) =>
        c.advocacy.topics.list({
          boardId: 'BRD000000000001',
          _page: 1,
          _count: 1000,
          _order: 'name,1',
        }),
      '/board-topic?boardId=BRD000000000001&_page=1&_count=1000&_order=name%2C1',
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
      Id: '00F000000000001',
      Created: '2026-09-01 10:00:00',
      Name: 'Mentions',
      Network: 'Twitter',
      Type: 'tw.mention',
      StreamTabId: '018000000000001',
      CredentialId: '003000000000001',
      Position: 0,
    };
    const api = createFakeApi([{ Result: true, Items: [stream], Total: 26 }]);

    const page = await api.client.streams.streams.list();

    expect(page).toEqual({ Items: [stream], Total: 26 });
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

import { describe, it, expect } from 'vitest';
import { targetingPreset, userRow } from '../../fixtures/account/rows.js';
import { BOARD, advocateRow, boardRow, storyRow, topicRow } from '../../fixtures/advocacy/rows.js';
import { click, dashboardListItem } from '../../fixtures/analytics/rows.js';
import { webhookRow } from '../../fixtures/events/rows.js';
import { cannedResponse, conversationTag } from '../../fixtures/inbox/rows.js';
import { lead } from '../../fixtures/leads/rows.js';
import { mediaItem } from '../../fixtures/media/media.js';
import { upload } from '../../fixtures/media/uploads.js';
import { campaignRow } from '../../fixtures/publishing/campaigns.js';
import { linkRow } from '../../fixtures/publishing/links.js';
import { postRow, profiles } from '../../fixtures/publishing/posts.js';
import { tagRow } from '../../fixtures/publishing/tags.js';
import { createFakeApi } from '../../helpers/fake-api.js';
import { id } from '../../helpers/id.js';
import { describeListAll, type PagedList } from '../../helpers/list-all.js';
import { publicMethodNames } from '../../helpers/public-methods.js';

// Each entry cites the controller that reads the page, with the sizes it takes, and the query that
// selects the row.
const LISTS: PagedList[] = [
  {
    // CnameController.php:44-49, QueryCname.php:21-27 (any _count: its page rules are empty).
    name: 'account.cnames.listAll',
    listAll: (c) => c.account.cnames.listAll(),
    url: '/cname?',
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
    listAll: (c) => c.account.conversionTags.listAll({ _order: 'tag,1' }),
    url: '/conversion-tag?_order=tag%2C1&',
    row: (i) => ({
      Id: id('029', i),
      Tag: `signup-${i}`,
      Value: '10',
      Status: 'active',
      Conversions: 3,
    }),
  },
  {
    // CredentialController.php:44-60, 87-99; QueryCredentials.php:34-57.
    name: 'account.socialProfiles.listAll',
    listAll: (c) => c.account.socialProfiles.listAll({ network: 'LinkedIn', includeInvalid: 1 }),
    url: '/credential?network=LinkedIn&includeInvalid=1&',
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
    listAll: (c) => c.account.socialProfiles.listAllTargetingPresets('003000000000001'),
    url: '/credential/003000000000001/targeting-presets?',
    row: targetingPreset,
  },
  {
    // IntegrationController.php:89-102, QueryIntegration.php:31-56, 68-93.
    name: 'account.integrations.listAll',
    listAll: (c) => c.account.integrations.listAll({ type: 'salesforce' }),
    url: '/integration?type=salesforce&',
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
    // UserController.php:105-108, QueryUsers.php:21-30.
    name: 'account.users.listAll',
    listAll: (c) => c.account.users.listAll({ q: 'okto', _order: 'name,1' }),
    url: '/user?q=okto&_order=name%2C1&',
    row: userRow,
  },
  {
    // AdvocateController::indexAction answers AdvocatesQueryDAO::query(): Items and Total
    // (AdvocateController.php:652-681, AdvocatesQueryDAO.php:672-678); _page and _count from
    // AdvocatesQueryParser.php:139-147.
    name: 'advocacy.advocates.listAll',
    listAll: (c) =>
      c.advocacy.advocates.listAll({ boardId: BOARD, role: 'contributor', _order: 'shares,0' }),
    url: `/advocate?boardId=${BOARD}&role=contributor&_order=shares%2C0&`,
    row: advocateRow,
  },
  {
    // BoardController::indexAction drops _count, so QueryBoards serves its first page rule, 100
    // (BoardController.php:45-53, QueryBoards.php:134-135).
    name: 'advocacy.boards.listAll',
    listAll: (c) => c.advocacy.boards.listAll(),
    url: '/board?',
    row: boardRow,
  },
  {
    // StoryController::indexAction answers StoryQuery::queryByPageNumber(): Count, Offset, Total and
    // Items (StoryController.php:920-926, StoryQuery.php:343-363); _count 1-100 (:837-840).
    name: 'advocacy.stories.listAll',
    listAll: (c) => c.advocacy.stories.listAll({ boardId: BOARD, status: 'published' }),
    url: `/story?boardId=${BOARD}&status=published&`,
    row: storyRow,
    page: (rows, total) => ({
      Result: true,
      Count: rows.length,
      Offset: 0,
      Total: total,
      Items: rows,
    }),
  },
  {
    // BoardTopicController.php:43-57, QueryTopic.php:82-86 (1 to 1000 a page).
    name: 'advocacy.topics.listAll',
    listAll: (c) => c.advocacy.topics.listAll({ boardId: BOARD, q: 'Product' }),
    url: `/board-topic?boardId=${BOARD}&q=Product&`,
    row: topicRow,
  },
  {
    // QueryClicks.php:109-110 (10, 25, 50, 100 or 200 a page).
    name: 'analytics.clicks.listAll',
    listAll: (c) => c.analytics.clicks.listAll({ campaignId: '002000000000001', convertsOnly: 1 }),
    url: '/click?campaignId=002000000000001&convertsOnly=1&',
    pageSize: 200,
    row: click,
  },
  {
    // DashboardController.php:26-39 (any _count).
    name: 'analytics.dashboards.listAll',
    listAll: (c) => c.analytics.dashboards.listAll({ search: 'Weekly', visibility: 'shared' }),
    url: '/dashboard?search=Weekly&visibility=shared&',
    row: dashboardListItem,
  },
  {
    // WebhookController.php:130-160, QueryWebhooks.php:25-36, 55.
    name: 'events.webhooks.listAll',
    listAll: (c) => c.events.webhooks.listAll({ event: 'postCreated', _order: 'created,1' }),
    url: '/webhook?event=postCreated&_order=created%2C1&',
    row: webhookRow,
  },
  {
    // WebhookLogController.php:38-51, QueryWebhookPayloadLogs.php:33-70. The caller's order comes
    // first; created,0 and id,0 follow (DataQueryParser.php:88-93 adds one ORDER BY per | field).
    name: 'events.webhookLog.listAll',
    listAll: (c) => c.events.webhookLog.listAll('0WA000000000001', { _order: 'responseCode,1' }),
    url: '/webhook-log/0WA000000000001?_order=responseCode%2C1%7Ccreated%2C0%7Cid%2C0&',
    row: (i) => ({
      Id: id('0WC', i),
      WebhookPayloadId: id('0WB', i),
      WebhookRequestId: '0WD000000000001',
      Created: '2026-12-01 12:00:00',
      ResponseCode: 200,
      ExecutionTime: 120,
      Error: null,
      Payload: `{"Id":"${id('004', i)}"}`,
    }),
  },
  {
    // CannedResponseController.php:47-58, CannedResponseQuery.php:155-197 (any _count).
    name: 'inbox.cannedResponses.listAll',
    listAll: (c) => c.inbox.cannedResponses.listAll({ q: 'Welcome', _order: 'name,1' }),
    url: '/canned-response?q=Welcome&_order=name%2C1&',
    row: cannedResponse,
  },
  {
    // ConversationTagController.php:39-52, QueryConversationTags.php:55-58 (at most 20 a page).
    name: 'inbox.conversationTags.listAll',
    listAll: (c) => c.inbox.conversationTags.listAll({ q: 'Tag', _order: 'tag,1' }),
    url: '/conversation-tag?q=Tag&_order=tag%2C1&',
    pageSize: 20,
    row: conversationTag,
  },
  {
    // LeadController.php:134-192 (1 to 100 a page).
    name: 'leads.leads.listAll',
    listAll: (c) => c.leads.leads.listAll({ search: 'ada', all_leads: true }),
    url: '/lead?search=ada&all_leads=true&',
    row: lead,
  },
  {
    // MediaFolderController.php:33-62, MediaFoldersDAO.php:38-44, 218-260.
    name: 'media.folders.listAll',
    listAll: (c) =>
      c.media.folders.listAll({ folderId: '035000000000001', orderBy: 'name', orderDir: 'desc' }),
    url: '/media-folder?folderId=035000000000001&orderBy=name&',
    row: (i) => ({
      Id: id('035', i + 1),
      Name: `Folder ${i}`,
      FolderId: '035000000000001',
      Created: '2026-05-01 00:00:00',
      FilesCount: 0,
    }),
  },
  {
    // MediaController.php:84-88, QueryMedia.php:56-100, 110-152 (100 is one of its page sizes).
    name: 'media.media.listAll',
    listAll: (c) => c.media.media.listAll({ type: 'Video', folderId: '' }),
    url: '/media?type=Video&folderId=&',
    row: (i) => ({
      ...mediaItem,
      Id: id('026', i),
      FolderId: null,
      Type: 'Video',
      Name: `clip-${i}.mp4`,
      MimeType: 'video/mp4',
    }),
  },
  {
    // UploadController.php:147-173 (1 to 100 a page), each row through formatObject (:106-123).
    name: 'media.uploads.listAll',
    listAll: (c) => c.media.uploads.listAll({ status: 'complete' }),
    url: '/upload?status=complete&',
    row: (i) => ({ ...upload, Id: id('0up', i), MediaId: id('026', i) }),
  },
  {
    // CustomCalendarEventsController.php:219-249 keys Items by event ID.
    name: 'publishing.calendar.customEvents.listAll',
    listAll: (c) => c.publishing.calendar.customEvents.listAll({ _order: 'startDateTime' }),
    url: '/calendar/custom-events?_order=startDateTime&',
    row: (i) => ({
      ID: id('0ce', i),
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
  {
    // CampaignController.php:87-106, QueryCampaignIndex.php:118-132 (1 to 200 a page).
    name: 'publishing.campaigns.listAll',
    listAll: (c) =>
      c.publishing.campaigns.listAll({ q: 'launch', status: 'active,paused', _order: 'name,1' }),
    url: '/campaign?q=launch&status=active%2Cpaused&_order=name%2C1&',
    row: (i) => ({ ...campaignRow, Id: id('002', i), Name: `Product launch ${i}` }),
  },
  {
    // LinkController.php:16-26, 49-79; QueryLinks.php:20-40 (25, 50 or 100 a page).
    name: 'publishing.links.listAll',
    listAll: (c) =>
      c.publishing.links.listAll({ credentialIds: '003000000000001', _order: 'created,1' }),
    url: '/link?credentialIds=003000000000001&_order=created%2C1&',
    row: (i) => ({ ...linkRow, Id: id('008', i), Hash: `aB${String(i).padStart(4, '0')}` }),
  },
  {
    // MessageController.php:545-576; QueryMessageAssets.php:19-24, 64-110 selects m.* without
    // Extra and OriginMessageId (trimmed here).
    name: 'publishing.messages.listAll',
    listAll: (c) => c.publishing.messages.listAll({ campaignId: '002000000000001' }),
    url: '/message?campaignId=002000000000001&',
    row: (i) => ({
      Id: id('005', i),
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
    // PostController.php:451-477, 775-811; QueryPosts.php:41-44 joins the profiles with a comma.
    name: 'publishing.posts.listAll',
    listAll: (c) =>
      c.publishing.posts.listAll({
        campaignId: '002000000000001',
        status: 'complete',
        source: 'API',
        before: '2026-12-31 00:00:00',
        _order: 'startDateTime,0',
      }),
    url:
      '/post?campaignId=002000000000001&status=complete&source=API&before=2026-12-31+00%3A00%3A00' +
      '&_order=startDateTime%2C0&',
    row: (i) => ({ ...postRow, Id: id('004', i) }),
    item: (row) => ({ ...row, Credentials: profiles }),
  },
  {
    // TagController.php:63-70, QueryMessageTags.php:19-24, 48-61 (1 to 1000 a page).
    name: 'publishing.tags.listAll',
    listAll: (c) => c.publishing.tags.listAll({ _order: 'tag,1' }),
    url: '/tag?_order=tag%2C1&',
    row: (i) => ({ ...tagRow, Id: id('0AF', i), Tag: `Tag ${i}` }),
  },
  {
    // StreamController.php:200-213; QueryStream.php:13-36 selects eight columns, with Position cast
    // to an int.
    name: 'streams.streams.listAll',
    listAll: (c) =>
      c.streams.streams.listAll({ streamTabId: '018000000000001', _order: 'position,1' }),
    url: '/stream?streamTabId=018000000000001&_order=position%2C1&',
    row: (i) => ({
      Id: id('00F', i),
      Created: '2026-12-01 09:00:00',
      Name: `Mentions ${i}`,
      Network: 'Twitter',
      Type: 'tw.mention',
      StreamTabId: '018000000000001',
      CredentialId: '003000000000001',
      Position: i,
    }),
  },
  {
    // StreamTabController.php:40-46, QueryStreamTabs.php:19-24; a tab starts active
    // (Monitorlist.php:31).
    name: 'streams.tabs.listAll',
    listAll: (c) => c.streams.tabs.listAll({ _order: 'name,1' }),
    url: '/stream-tab?_order=name%2C1&',
    row: (i) => ({
      Id: id('018', i),
      Name: `Tab ${i}`,
      Status: 'active',
      Created: '2026-12-01 09:00:00',
    }),
  },
];

// TeamController::indexAction answers every team at once (TeamController.php:78-85), and
// LeadActivityController pages by the Next of the page before (LeadActivityController.php:109-125).
const LISTS_WITHOUT_PAGE_NUMBERS = ['account.teams.listAll', 'leads.activities.listAll'];

describeListAll(LISTS);

describe('the table of lists that page', () => {
  it('has every public listAll method, except the lists without page numbers', () => {
    const methods = publicMethodNames(createFakeApi([]).client).filter((name) =>
      /\.listAll\w*$/.test(name),
    );

    expect([...LISTS.map(({ name }) => name), ...LISTS_WITHOUT_PAGE_NUMBERS].sort()).toEqual(
      methods.sort(),
    );
  });
});

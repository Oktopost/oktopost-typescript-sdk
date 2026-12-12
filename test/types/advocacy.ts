// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// Each fixture is what the API sends, shaped from the PHP cited next to it, assigned to the SDK
// type: a field the type lacks, a required field the API leaves out, or a value outside a union
// fails the typecheck.
import { expectTypeOf } from 'vitest';
import type {
  Advocate,
  AdvocateCustomField,
  AdvocateCustomFieldAnswer,
  AdvocateListAllParams,
  AdvocateListItem,
  AdvocateListParams,
  AdvocateShareAmountOperator,
  BulkUpdateAdvocateEntry,
  BulkUpdateAdvocatesParams,
  BulkUpdateAdvocatesResponse,
  Board,
  BoardConfig,
  CreateNormalStoryParams,
  Story,
  StoryListItem,
  StoryListParams,
  StoryMessage,
  Topic,
  UpdateAdvocateParams,
} from '../../src/types/advocacy.js';

// Advocates
// AdvocatesQueryDAO.php:133-162,686-788: these come with or without boardId.
const withoutBoard: AdvocateListItem = {
  Email: 'ann@example.com',
  Id: '00A000000000002',
  LastBoardLogin: '2026-12-01 09:00:00',
  Name: 'Ann Lee',
  PictureUrl: null,
  LastSeen: '2026-12-01 09:00:00',
  Shares: 3,
  RoleId: 'advocate',
  Role: 'advocate',
  Leaderboards: [],
};

// A row of a board adds its custom fields, join date and agent (AdvocatesQueryDAO.php:704-709,750-758)
{
  const answered: AdvocateCustomField = {
    FieldId: '0CF000000000001',
    FieldName: 'Region',
    IsRequired: true,
    Option: { ID: '0CO000000000001', Value: 'EMEA' },
  };
  // An unanswered field is an empty ArrayObject (CustomFieldEntityDAO.php:389-397).
  const unanswered: AdvocateCustomField = { ...answered, IsRequired: false, Option: {} };
  const onBoard: AdvocateListItem = {
    ...withoutBoard,
    Role: 'Champion',
    CustomFields: [answered, unanswered],
    BoardJoinDate: '2026-11-01 09:00:00',
    AgentId: null,
    AdvocateBoardAgentPostMode: 'review',
    // BoardLeaderboardModule.php:94-97, BoardLeaderboardDateRange.php:24-26.
    Leaderboards: [{ Id: 'ldb000000000001', Name: 'Monthly', DefaultDateRange: 'monthly' }],
  };

  // The empty answer has no Value, so a read must check for it first.
  // @ts-expect-error - Value is undefined when the advocate left the field blank
  const unchecked = unanswered.Option.Value.toUpperCase();
  const checked: string | undefined =
    unanswered.Option.Value !== undefined ? unanswered.Option.Value.toUpperCase() : undefined;

  // Shares is selected with or without a board (AdvocatesQueryDAO.php:142-159).
  const shares: number = withoutBoard.Shares;

  void [withoutBoard, onBoard, unchecked, checked, shares];
}

// Get and update with a board list every custom field of the board, each with the advocate's
// option or none (AdvocateModule.php:434-446, CustomField.php:58-78).
{
  const answered: AdvocateCustomFieldAnswer = {
    FieldId: '0CF000000000001',
    FieldName: 'Region',
    IsRequired: true,
    Options: [{ ID: '0CO000000000002', Value: 'EMEA' }],
  };
  const empty: AdvocateCustomFieldAnswer = { ...answered, IsRequired: false, Options: [] };

  expectTypeOf<Advocate['CustomFields']>().toEqualTypeOf<AdvocateCustomFieldAnswer[] | undefined>();
  void [answered, empty];
}

// An advocate from get without a board: User::getBoardRelatedData (User.php:1144-1160) with the
// time zone, profiles and active boards (AdvocateModule.php:88-103, BoardModule.php:99-108).
const advocate: Advocate = {
  Id: '00A000000000001',
  Created: '2026-01-10 09:00:00',
  Modified: '2026-06-01 09:00:00',
  Status: 'valid',
  Name: 'Jane Smith',
  FirstName: 'Jane',
  LastName: 'Smith',
  Email: 'jane@example.com',
  PictureUrl: null,
  LastBoardLogin: '2026-06-01 08:00:00',
  Timezone: 'Europe/London',
  Profiles: [],
  Boards: [{ Id: 'BRD000000000001', Name: 'Employees' }],
};

// With a board, and from update: topics, latest share, leaderboard, custom fields and agent
// (AdvocateModule.php:105-113,434-446, AdvocateTopicsModule.php:80-94).
{
  // A board with leaderboards on: one rank per leaderboard (AdvocateModule.php:161-206).
  const onBoard: Advocate = {
    ...advocate,
    Topics: [{ Id: 'TPC000000000001', Name: 'Product' }],
    LatestShares: [],
    Leaderboard: [
      {
        Id: 'ldb000000000001',
        Name: 'Monthly',
        Period: 'monthly',
        Points: 40,
        Rank: 2,
        TotalRanks: 12,
      },
    ],
    CustomFields: [],
    // Agent::toArray (Agent.php:13-51) with the advocate's settings (AdvocateModule.php:269-286).
    Agent: {
      ID: 'agn000000000001',
      Created: '2026-05-01 09:00:00',
      Modified: '2026-05-01 09:00:00',
      AccountID: '001000000000001',
      Type: 'advocacyAgent',
      Status: 'active',
      Name: 'Sharing assistant',
      BrandGuidelinesID: null,
      Settings: null,
      BoardIDs: ['BRD000000000001'],
      AdvocateBoardAgentSettings: null,
    },
  };
  // Without leaderboards: for no activity the ClickHouse ranks send Metric 0 and the last rank
  // (LeaderBoardClickHouseDAO.php:165, LeaderboardModule.php:127-134), the older ones null (:208-267).
  const clickhouse: Advocate = {
    ...onBoard,
    Leaderboard: {
      share: { Rank: 3, TotalRanks: 12, Metric: 7 },
      click: { Rank: 12, TotalRanks: 12, Metric: 0 },
    },
    Agent: null,
  };
  const legacy: Advocate = { ...onBoard, Leaderboard: { share: null, click: null } };

  // @ts-expect-error - the API sends the boards as Boards, never BoardIds
  const boardIds = advocate.BoardIds;
  const topicNames: string[] = (onBoard.Topics ?? []).map((topic) => topic.Name);
  // Each kind of leaderboard needs a check before its fields are read.
  // @ts-expect-error - a list of leaderboards has no share
  const unchecked = clickhouse.Leaderboard?.share;
  const share =
    clickhouse.Leaderboard && !Array.isArray(clickhouse.Leaderboard)
      ? clickhouse.Leaderboard.share
      : null;

  void [clickhouse, legacy, boardIds, topicNames, unchecked, share];
}

// An update needs a role or custom fields: with neither the API answers 400
// (AdvocateController.php:763-822, 542-627).
{
  const role: UpdateAdvocateParams = { boardId: 'BRD000000000001', role: 'contributor' };
  const fields: UpdateAdvocateParams = {
    boardId: 'BRD000000000001',
    customFields: { '0CF000000000001': '0CO000000000002', '0CF000000000002': '' },
  };
  // @ts-expect-error - neither role nor customFields
  const nothing: UpdateAdvocateParams = { boardId: 'BRD000000000001' };
  // @ts-expect-error - the same for an entry of a bulk update
  const bareEntry: BulkUpdateAdvocateEntry = { userId: '00A000000000001' };
  const bulk: BulkUpdateAdvocatesParams = {
    boardId: 'BRD000000000001',
    users: [
      { userId: '00A000000000001', role: 'contributor' },
      { userId: '00A000000000002', customFields: { '0CF000000000001': '0CO000000000001' } },
    ],
  };

  void [role, fields, nothing, bareEntry, bulk];
}

// The list filters the docs list (AdvocatesQueryParser.php:91-99,139-142,179-361)
{
  const docs: AdvocateListParams = {
    boardId: 'BRD000000000001',
    q: 'jane',
    lastSeen: 30,
    _order: 'shares,0',
  };
  const filters: AdvocateListParams = {
    boardId: 'BRD000000000001',
    role: ['contributor', 'champion'],
    customFields: { '0CF000000000001': ['0CO000000000001', 'none'] },
    leaderboard: 'none',
    neverSeen: true,
    sharesPeriod: 30,
    shareAmountOperator: '>=',
    shareAmountValue: 5,
    _count: 10,
  };
  // Operator.php:13-18.
  const operators: AdvocateShareAmountOperator[] = ['==', '!=', '>', '>=', '<', '<='];
  // @ts-expect-error - not one of the operators Operator.php:13-18 accepts
  const operator: AdvocateListParams = { boardId: 'BRD000000000001', shareAmountOperator: '=' };

  void [docs, filters, operators, operator];
}

// The board filters need boardId, and the activity filters exclude each other: the API answers
// 400 otherwise (AdvocatesQueryParser.php:328-349).
{
  const none: AdvocateListParams = {};
  const search: AdvocateListParams = { q: 'jane', _page: 1, _count: 50, _order: 'name,1' };
  const neverSeenOrOther: AdvocateListParams = {
    boardId: 'BRD000000000001',
    lastSeen: 7,
    neverSeen: false,
  };
  const all: AdvocateListAllParams = { boardId: 'BRD000000000001', notSeen: 30, role: 'champion' };
  // @ts-expect-error - role needs boardId
  const role: AdvocateListParams = { role: 'champion' };
  // @ts-expect-error - customFields needs boardId
  const customFields: AdvocateListParams = { customFields: { '0CF000000000001': 'none' } };
  // @ts-expect-error - leaderboard needs boardId
  const leaderboard: AdvocateListParams = { leaderboard: 'none' };
  // @ts-expect-error - sharesPeriod needs boardId
  const sharesPeriod: AdvocateListParams = { sharesPeriod: 30 };
  // @ts-expect-error - shareAmountOperator needs boardId
  const shareAmount: AdvocateListParams = { shareAmountOperator: '>' };
  // @ts-expect-error - lastSeen needs boardId
  const lastSeen: AdvocateListParams = { lastSeen: 7 };
  // @ts-expect-error - lastSeen and notSeen exclude each other
  const both: AdvocateListParams = { boardId: 'BRD000000000001', lastSeen: 7, notSeen: 30 };
  // @ts-expect-error - so do notSeen and neverSeen
  const never: AdvocateListAllParams = { boardId: 'BRD000000000001', notSeen: 30, neverSeen: true };

  void [none, search, neverSeenOrOther, all, role, customFields, leaderboard, sharesPeriod];
  void [shareAmount, lastSeen, both, never];
}

// A bulk update resolves with the updated users and the refused entries (AdvocateController.php:353-366).
{
  const result: BulkUpdateAdvocatesResponse = { Users: [], Errors: [] };
  const refused: string[] = result.Errors.map((error) => error.ErrorMessage);
  expectTypeOf<BulkUpdateAdvocatesResponse>().not.toHaveProperty('Result');

  void refused;
}

// The story list filters (StoryController.php:832-911)
{
  const filters: StoryListParams = {
    status: 'published',
    approveStatus: 'approved',
    createdBy: '00A000000000001,00A000000000002',
    topicIds: ['TPC000000000001'],
    isRepost: false,
  };
  // @ts-expect-error - approveStatus, not status, takes pending
  const pending: StoryListParams = { status: 'pending' };

  void [filters, pending];
}

// A normal story takes tag names (StoryController.php, TagNamesInput).
{
  const tagged: CreateNormalStoryParams = {
    title: 'Launch',
    description: 'Our new report',
    campaignId: '002000000000001',
    tags: ['Launch'],
  };

  void tagged;
}

// Boards
// BoardConfig::getData (BoardConfig.php:85-131,845-881) as QueryBoards.php:218-229 sends it.
const config: BoardConfig = {
  AdvocateLimit: null,
  Slug: 'oktopost',
  Color: '#3492bf',
  LogoId: '',
  IconId: '',
  BrowserIconID: '',
  Logo: '',
  Icon: '',
  BrowserIcon: '',
  LogoPosition: 'left',
  LogoUsage: ['board', 'email'],
  DefaultExpiration: 'in_3_months',
  IsLeaderboardEnabled: false,
  IsGamificationEnabled: false,
  IsApprovalsEnabled: false,
  AllowChannelsWithoutApproval: true,
  LastLeaderboardActivationDate: null,
  IsAnalyticsEnabled: true,
  PostAddress: '',
  Terms: '',
  NotificationsEnabled: true,
  NotificationsDay: '',
  NotificationsTimeUTC: 9,
  NotificationsHour: 11,
  EmailContentNotificationConfig: {
    IsEnabled: true,
    Frequency: 'weekly',
    Days: ['monday'],
    Hour: 11,
    Minute: 0,
  },
  SignUpEnabled: true,
  SignUpDomains: 'example.com,example.org',
  IsAllowSuggestionsEnabled: true,
  IsStoriesEnabled: true,
  CanManipulateStoriesFeature: true,
  CanManipulateGamificationFeature: true,
  IsMessageEditEnabled: true,
  Channels: 'FacebookPersonal,LinkedInPersonal,Twitter',
  // QueryBoards.php:223 replaces the stored JSON with getRolesAsArray() (BoardRole.php:25-30).
  Roles: [
    {
      Id: 'advocate',
      Name: 'Advocate',
      Matrix: { Messages: { Share: true } },
      IsDefaultRole: true,
      IsEditable: false,
    },
  ],
  DefaultRole: 'advocate',
  AnalyticsNotifications: { IsEnabled: false, Frequency: 'weekly', Day: 1, Hour: 9, TimeUTC: 7 },
  ButtonColor: '#3492bf',
  EmailSenderName: 'Oktopost',
  EmailContentCustomSubject: '',
  EmailAnalyticsCustomSubject: '',
  MaxCustomFieldsCount: 10,
  HasAiRephrase: false,
  PreselectTopicsByDefault: false,
  MessageTone: 'professional',
  IsSlackNotificationsEnabled: false,
  StoryFeatureEnabledDate: '2026-01-01 00:00:00',
  WorkflowID: '',
};

// A board without custom fields has no CustomFields key (QueryBoards.php:174-229)
{
  const board: Board = {
    Config: config,
    Created: '2026-01-01 09:00:00',
    Id: 'BRD000000000001',
    Name: 'Oktopost advocates',
    Status: 'active',
    UsersCount: 12,
    HasPendingMessages: false,
    HasTopics: true,
  };
  // The leaderboard configs come only when the leaderboard is on (BoardConfig.php:861-878).
  const withLeaderboard: BoardConfig = {
    ...config,
    IsLeaderboardEnabled: true,
    LeaderboardConfig: { BoardActions: [], NetworkEvents: [], IsDefaultConfig: true },
    DefaultLeaderboardConfig: { BoardActions: [], NetworkEvents: [], IsDefaultConfig: true },
  };
  const fetched: Board = {
    ...board,
    Config: withLeaderboard,
    // Advocacy/CustomFields/CustomField.php:58-78; BoardController.php:32-40.
    CustomFields: [
      {
        ID: '0CF000000000001',
        FieldName: 'Region',
        Description: '',
        IsRequired: true,
        IsShownInSelfSignUp: true,
        Options: [{ ID: '0CO000000000001', Value: 'EMEA' }],
      },
    ],
    Teams: [{ Id: '025000000000001', Name: 'EMEA' }],
  };

  expectTypeOf<BoardConfig['NotificationsTimeUTC']>().toEqualTypeOf<number>();
  expectTypeOf<BoardConfig['SignUpDomains']>().toEqualTypeOf<string>();
  void [board, fetched];
}

// Stories and topics
// A story preview frame is a number (Story.php:98)
{
  expectTypeOf<Story['PreviewFrame']>().toEqualTypeOf<number | null>();
}

// One story has its messages, media and topics by id and its tags with their ids, and a repost has
// the post it shares; a list row has lists and names instead (StoryQueryObjectsLoader.php:196-483).
{
  // StoryQueryObjectsLoader.php:391-408; a message without a video has NULL in the video columns.
  const message: StoryMessage = {
    Id: '005000000000001',
    Network: 'LinkedIn',
    Message: 'We just shipped the Q4 report.',
    Type: 'image',
    Mentions: [],
    AltTexts: ['The cover of the Q4 report'],
    LinkTitle: '',
    LinkUrl: '',
    Description: '',
    ImageUrl: '',
    VideoPreview: null,
    VideoTitle: null,
    VideoSubtitle: null,
    PreviewFrame: null,
    Media: [],
  };
  // A new story: ModifiedBy is set by the first edit (Story.php:73, StoryObjects.php:1085).
  const fields = {
    ID: '0AS000000000001',
    Created: '2026-12-01 09:00:00',
    Modified: '2026-12-01 09:00:00',
    AccountId: '001000000000001',
    CreatedBy: '00A000000000001',
    ModifiedBy: null,
    BoardId: 'BRD000000000001',
    CampaignId: '002000000000001',
    PublishDate: '2026-12-01 09:00:00',
    ExpirationDate: '2027-06-01 09:00:00',
    IsFeatured: false,
    Title: null,
    Description: null,
    ImageUrl: null,
    LinkTitle: null,
    LinkUrl: null,
    LinkDescription: null,
    LinkContent: null,
    Type: 'post-attachment',
    Status: 'approved',
    PostlogId: '007000000000001',
    ShareCount: 2,
    AltTexts: null,
    VideoTitle: null,
    VideoPreview: null,
    VideoSubtitle: null,
    PreviewFrame: null,
    WorkflowId: null,
  };
  const repost: Story = {
    ...fields,
    Messages: { [message.Id]: message },
    Media: { '026000000000001': { Id: '026000000000001', Type: 'image' } },
    Topics: { TPC000000000001: { Id: 'TPC000000000001', Name: 'Product' } },
    Tags: [{ Id: '0AF000000000001', Tag: 'Launch' }],
    // BaseObject.php:55-57 with Postlog.php:145-174.
    Postlog: {
      Id: '007000000000001',
      Created: '2026-11-30 10:00:00',
      Modified: '2026-11-30 10:05:00',
      Status: 'success',
      AccountId: '001000000000001',
      CampaignId: '002000000000001',
      PostId: '004000000000001',
      MessageId: '005000000000001',
      CredentialId: '003000000000001',
      Network: 'LinkedIn',
      GroupId: '',
      GroupName: '',
      RemoteId: 'urn:li:share:7000000000000000001',
      Error: '',
      ErrorCode: '',
      Note: '',
      LinkId: '',
      Clicks: 0,
      Converts: 0,
      Comments: 0,
      NewComments: 0,
      Likes: 3,
      NextDataUpdate: '2026-12-01 10:00:00',
      LastCommentFound: '',
      RemoteUrl: 'https://www.linkedin.com/feed/update/urn:li:share:7000000000000000001',
      UpdateKey: '',
      SDBId: null,
      PublishedDate: '2026-11-30 10:00:00',
      PrivacyStatus: null,
    },
  };
  const notRepost: Story = { ...repost, PostlogId: null, Postlog: null };
  // StoryQuery.php:128-146; SharedBy comes from BoardStoriesEnrichment.php:17-51.
  const row: StoryListItem = {
    ...fields,
    Messages: [message],
    Media: [{ Id: '026000000000001', Type: 'image' }],
    Topics: ['Product'],
    Tags: ['Launch'],
    Postlog: [],
    PreviewStatus: 'published',
    // PostlogDAO.php:133-153, Credential.php:228-260.
    ResharePostAuthor: {
      Id: '003000000000001',
      Name: 'Oktopost',
      DisplayName: 'Oktopost EMEA',
      Type: 'page',
      Network: 'LinkedIn',
      NetworkAccountId: '2414183',
      NetworkUsername: 'oktopost',
      ImageLink: 'https://media.example.com/logo.png',
      RemoteUrl: 'https://www.linkedin.com/company/oktopost',
    },
    SharedBy: [
      { Id: '00A000000000002', Name: 'Ann Lee', PictureUrl: null, Email: 'ann@example.com' },
    ],
  };

  const topicNames: string[] = Object.values(repost.Topics).map((topic) => topic.Name);
  // @ts-expect-error - a list row names its topics; only one story has them by id
  const topicOfRow: string = row.Topics.TPC000000000001.Name;
  // @ts-expect-error - only a list row has the preview status
  const previewStatus: string = repost.PreviewStatus;

  void [notRepost, topicNames, topicOfRow, previewStatus];
}

// A topic counts with numbers and lists its custom fields (QueryTopic.php:47-54,115-126)
{
  const topic: Topic = {
    Id: 'TPC000000000001',
    Name: 'Product',
    BoardId: 'BRD000000000001',
    Used: 4,
    Subscribers: 12,
    LastUsedDate: '2026-12-01 09:00:00',
    CustomFields: [
      {
        FieldId: '0CF000000000001',
        FieldName: 'Region',
        Options: [{ ID: '0CO000000000001', Value: 'EMEA' }],
      },
    ],
  };

  void topic;
}

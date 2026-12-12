// Response bodies of the advocacy endpoints, shaped from Oktopost-App origin/master; each export
// cites the PHP that builds it.
import type { StoryListItem } from '../../../src/types/advocacy.js';

export const BOARD = 'BRD000000000001';

export function oktopostId(prefix: string, index: number): string {
  return `${prefix}${String(index).padStart(12, '0')}`;
}

// BoardConfig::getData (board/src/BoardService/Objects/BoardConfig.php:83-131,845-881) as
// QueryBoards::loadData sends it, with Roles from getRolesAsArray (QueryBoards.php:218-229). The
// leaderboard is off, so there is no LeaderboardConfig (:875-878).
export const boardConfig = {
  AdvocateLimit: null,
  Slug: 'oktopost',
  Color: '#3492bf',
  LogoId: '',
  IconId: '',
  BrowserIconID: '',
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
  Logo: '',
  Icon: '',
  BrowserIcon: '',
};

// A row of QueryBoards (QueryBoards.php:113-118 selects Id, Name, Status, Created; :174-215 adds
// HasTopics, and CustomFields only for a board that has some; :218-229 adds Config, UsersCount and
// HasPendingMessages).
export function boardRow(index: number) {
  return {
    Id: oktopostId('BRD', index),
    Name: `Employees ${index}`,
    Status: 'active',
    Created: '2026-01-01 09:00:00',
    HasTopics: true,
    Config: boardConfig,
    UsersCount: 12,
    HasPendingMessages: false,
  };
}

// A row of GET /advocate with a board: AdvocatesQueryDAO.php:133-162 (columns), :686-788 (each row's
// CustomFields from the board's fields, Leaderboards, AgentId and AdvocateBoardAgentPostMode).
export function advocateRow(index: number) {
  return {
    Email: `jane${index}@example.com`,
    Id: oktopostId('00A', index),
    LastBoardLogin: '2026-06-01 08:00:00',
    Name: `Jane Smith ${index}`,
    PictureUrl: null,
    LastSeen: '2026-06-01 08:00:00',
    Shares: 4,
    RoleId: 'contributor',
    Role: 'contributor',
    CustomFields: [],
    BoardJoinDate: '2026-01-10 09:00:00',
    AgentId: null,
    AdvocateBoardAgentPostMode: null,
    Leaderboards: [],
  };
}

// A row of GET /board-topic: QueryTopic.php:47-54 (columns, Used is a COUNT), :115-126 (CustomFields
// from CustomFieldEntityDAO.php:294-330, one entry per field with its options).
export function topicRow(index: number) {
  return {
    Id: oktopostId('TPC', index),
    Name: `Product ${index}`,
    BoardId: BOARD,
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
}

// The fields of a Story (library/Oktopost/Advocacy/Stories/Story.php:65-108), without the crawl
// dates StoryController::filterOneStory removes (StoryController.php:812-818).
const storyFields = {
  ID: '0AS000000000001',
  Created: '2026-12-01 09:00:00',
  Modified: '2026-12-01 09:00:00',
  AccountId: '001000000000001',
  CreatedBy: '00A000000000001',
  ModifiedBy: null,
  BoardId: BOARD,
  CampaignId: '002000000000001',
  PublishDate: '2026-12-01 09:00:00',
  ExpirationDate: '2027-06-01 09:00:00',
  IsFeatured: false,
  Title: 'Product launch',
  Description: 'Share the Q4 launch.',
  ImageUrl: null,
  LinkTitle: null,
  LinkUrl: null,
  LinkDescription: null,
  LinkContent: null,
  Type: 'text',
  Status: 'approved',
  PostlogId: null,
  ShareCount: 0,
  AltTexts: null,
  VideoTitle: null,
  VideoPreview: null,
  VideoSubtitle: null,
  PreviewFrame: null,
  WorkflowId: null,
};

// A text message without media or video (StoryQueryObjectsLoader.php:391-408, 142-145); the video
// columns are NULL (squids/db/2021/03/18/message_add_video_fields/init.sql).
const storyMessage = {
  Id: '005000000000001',
  Network: 'LinkedIn',
  Message: 'We just shipped the Q4 report.',
  Type: 'text',
  Mentions: [],
  AltTexts: [],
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

// An image (StoryQueryObjectsLoader.php:243-255).
const storyMedia = {
  Id: '026000000000001',
  Type: 'image',
  Resource: 'https://files.example.com/q4-report.png',
  VideoId: null,
  VideoPreview: null,
  AltText: 'The cover of the Q4 report',
  MimeType: 'image/png',
  Size: 48213,
  Width: 1200,
  Height: 627,
  Duration: null,
};

// One story, from get, create and update: StoryModule::load reads one id (StoryModule.php:121-137),
// so the loader sends each tag as Id and Tag, and the messages, media and topics keyed by id
// (StoryQueryObjectsLoader.php:196-431); Postlog stays [] for a story that is not a repost.
export const story = {
  ...storyFields,
  Messages: { [storyMessage.Id]: storyMessage },
  Media: { [storyMedia.Id]: storyMedia },
  Topics: { TPC000000000001: { Id: 'TPC000000000001', Name: 'Product' } },
  Tags: [
    { Id: '00E000000000001', Tag: 'Product Launch' },
    { Id: '00E000000000002', Tag: 'Q4 Report' },
  ],
  Postlog: [],
};

// A row of GET /story: StoryQuery::onLoadAll (StoryQuery.php:74-166) sends the messages and media as
// lists and the topics and tags by name (StoryQueryObjectsLoader.php:271-277, 300-346, 422-428), and
// adds PreviewStatus (Story.php:245-263) and ResharePostAuthor.
export function storyRow(index: number) {
  return {
    ...storyFields,
    ID: oktopostId('0AS', index),
    Title: `Product launch ${index}`,
    Messages: [storyMessage],
    Media: [storyMedia],
    Topics: ['Product'],
    Tags: ['Product Launch'],
    Postlog: [],
    PreviewStatus: 'published',
    ResharePostAuthor: null,
  } satisfies StoryListItem;
}

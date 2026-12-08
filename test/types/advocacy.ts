// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// Each fixture is what the API sends, shaped from the PHP cited next to it, assigned to the SDK
// type: a field the type lacks, a required field the API leaves out, or a value outside a union
// fails the typecheck.
import { expectTypeOf } from 'vitest';
import type {
  AdvocateCustomField,
  AdvocateListItem,
  Board,
  BoardConfig,
  Story,
  Topic,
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
    Leaderboards: [{ Id: '0LB000000000001', Name: 'Monthly', DefaultDateRange: 'monthly' }],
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
    Id: '0BD000000000001',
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
    Teams: [{ Id: '0TM000000000001', Name: 'EMEA' }],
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

// A topic counts with numbers and lists its custom fields (QueryTopic.php:47-54,115-126)
{
  const topic: Topic = {
    Id: '0TO000000000001',
    Name: 'Product',
    BoardId: '0BD000000000001',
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

import type { Flag, PaginationParams } from './common.js';

export interface AdvocateProfile {
  Id: string;
  Created: string;
  Name: string;
  Status: string;
  Network: string;
  ImageLink: string;
  NetworkUsername: string;
}

export interface AdvocateShare {
  Id: string;
  Created: string;
  CreatedBy: string;
  Network: string;
  CredentialId: string;
  CredentialImage: string;
  Message: string;
  ImageUrl: string;
  LinkUrl: string;
  LinkTitle: string;
  Description: string;
  Type: string;
  /** The URL of the share's first media item; only when it has media. */
  Media?: string;
  StartDateTime: string;
  /** Until when the message is pinned to a board; only while it is pinned. */
  EndDateTime?: string;
  Status: string;
  Source: string;
  TargetGeo: string;
}

/**
 * An advocate as `advocates.get()` and `update()` return it. The optional fields come from `get()`
 * with `boardId`, and always from `update()`, and describe the advocate on that board.
 */
export interface Advocate {
  Id: string;
  Created: string;
  Modified: string;
  Status: string;
  Name: string;
  FirstName: string;
  LastName: string;
  Email: string;
  PictureUrl: string | null;
  /** When the advocate last logged in to a board, any of them; `0000-00-00 00:00:00` for never. */
  LastBoardLogin: string;
  Timezone: string;
  Profiles: AdvocateProfile[];
  /** The active boards the advocate is on; `[]` when none. */
  Boards: Array<{ Id: string; Name: string }>;
  /** The board's topics the advocate follows. */
  Topics?: Array<{ Id: string; Name: string }>;
  /**
   * The advocate's latest post on the board, or `[]`. Check its `Status`: it may not have gone out.
   */
  LatestShares?: AdvocateShare[];
  /**
   * With leaderboards on for the board, the advocate's rank on each leaderboard they are on (`[]`
   * when none); otherwise the advocate's rank by shares and by clicks over the previous calendar
   * month.
   */
  Leaderboard?: AdvocateLeaderboardRank[] | AdvocateRanks;
  /** One per custom field of the board. */
  CustomFields?: AdvocateCustomFieldAnswer[];
  /** The AI agent assigned to the advocate on the board, or `null`. */
  Agent?: AdvocateAgent | null;
}

/** An advocate's rank on one leaderboard of a board, over its default date range. */
export interface AdvocateLeaderboardRank {
  Id: string;
  Name: string;
  Period: 'weekly' | 'monthly' | 'quarterly';
  Points: number;
  /** `0` when the advocate has no points in the period. */
  Rank: number;
  TotalRanks: number;
}

/**
 * An advocate's rank by shares and by clicks over the previous calendar month, on a board without
 * leaderboards. Without activity a score is `null`, or has `Metric` `0` and the last rank.
 */
export interface AdvocateRanks {
  share: { Rank: number; TotalRanks: number; Metric: number } | null;
  click: { Rank: number; TotalRanks: number; Metric: number } | null;
}

export interface AdvocateAgent {
  ID: string;
  Created: string;
  Modified: string;
  AccountID: string;
  Type: 'advocacyAgent' | 'advocacyManager' | 'socialMediaManager';
  Status: 'active' | 'paused';
  Name: string;
  BrandGuidelinesID: string | null;
  Settings: Record<string, unknown> | null;
  BoardIDs: string[];
  /** The agent's settings for this advocate on the board, or `null`. */
  AdvocateBoardAgentSettings: Record<string, unknown> | null;
}

/**
 * A board custom field and the advocate's answer, as `advocates.get()` and `update()` return it.
 */
export interface AdvocateCustomFieldAnswer {
  FieldId: string;
  FieldName: string;
  IsRequired: boolean;
  /** The option the advocate has, or `[]` when the field is empty. */
  Options: Array<{ ID: string; Value: string }>;
}

export interface AdvocateCustomField {
  FieldId: string;
  FieldName: string;
  IsRequired: boolean;
  /** The advocate's answer, or `{}` when there is none: check `Option.Value !== undefined`. */
  Option: { ID: string; Value: string } | { ID?: undefined; Value?: undefined };
}

export interface AdvocateListItem {
  Email: string;
  Id: string;
  LastBoardLogin: string;
  Name: string;
  PictureUrl: string | null;
  /**
   * When the advocate was last active on the board; the time they joined it when they never were.
   * Without `boardId`, from one of the advocate's boards.
   */
  LastSeen: string;
  /**
   * The advocate's shares in the last `sharesPeriod` days, 30 by default. Without `boardId`, each
   * share counts once for every board the advocate is on.
   */
  Shares: number;
  RoleId: string;
  /** The name of a custom role, or the id of a built-in one. */
  Role: string;
  /** Only with `boardId`: one per custom field of the board. */
  CustomFields?: AdvocateCustomField[];
  /** Only with `boardId`. */
  BoardJoinDate?: string;
  /** Only with `boardId`. */
  AgentId?: string | null;
  /** Only with `boardId`. */
  AdvocateBoardAgentPostMode?: 'review' | 'automated' | null;
  /** Empty without `boardId`. */
  Leaderboards: Array<{
    Id: string;
    Name: string;
    DefaultDateRange: 'weekly' | 'monthly' | 'quarterly';
  }>;
}

/** How `advocates.list()` compares each advocate's `Shares` with `shareAmountValue`. */
export type AdvocateShareAmountOperator = '==' | '!=' | '>' | '>=' | '<' | '<=';

/**
 * What `advocates.listAll()` takes: every parameter of `list()` but the page. The filters after
 * `boardId` need it, since the API answers 400 to them without it, and `lastSeen`, `notSeen` and
 * `neverSeen` exclude each other.
 */
export type AdvocateListAllParams = {
  /**
   * `name`, `email`, `lastboardlogin`, `lastseen`, `shares` or `role`, optionally followed by `,0`
   * (descending) or `,1` (ascending, the default). Defaults to `name,1`. The API sorts by name,
   * ascending, for any other key.
   */
  _order?:
    | `${'name' | 'email' | 'lastboardlogin' | 'lastseen' | 'shares' | 'role'}${'' | ',0' | ',1'}`
    | undefined;
  /** Advocates whose name or email contains this text. */
  q?: string | undefined;
  /**
   * @deprecated Use `q`. The API searches name and email for both, and reads `email` only without
   * `q`.
   */
  email?: string | undefined;
} & (
  | {
      /**
       * Scope results to a specific board. The other filters need it, and it adds `CustomFields`,
       * `BoardJoinDate`, `AgentId` and `AdvocateBoardAgentPostMode` to each row.
       */
      boardId?: undefined;
      role?: undefined;
      customFields?: undefined;
      leaderboard?: undefined;
      lastSeen?: undefined;
      notSeen?: undefined;
      neverSeen?: undefined;
      sharesPeriod?: undefined;
      shareAmountOperator?: undefined;
      shareAmountValue?: undefined;
    }
  | ({
      /**
       * Scope results to a specific board. The other filters need it, and it adds `CustomFields`,
       * `BoardJoinDate`, `AgentId` and `AdvocateBoardAgentPostMode` to each row.
       */
      boardId: string;
      /**
       * A board role id, or several to match any of them. The built-in roles are `champion`,
       * `contributor` and `advocate`; a custom role goes by its id, not its name.
       */
      role?: string | readonly string[] | undefined;
      /**
       * Option ids keyed by custom field id (`0CF…`). A field matches its option, any of several,
       * or `none` for advocates without an answer; every field sent must match.
       */
      customFields?: Record<string, string | readonly string[]> | undefined;
      /**
       * A leaderboard id, several to match any of them, or `none` for advocates on no leaderboard.
       */
      leaderboard?: string | readonly string[] | undefined;
      /** 1 to 365; defaults to 30. The days each advocate's `Shares` counts. */
      sharesPeriod?: number | undefined;
      /** Keeps the advocates whose `Shares` compares so with `shareAmountValue`. */
      shareAmountOperator?: AdvocateShareAmountOperator | undefined;
      /** Defaults to 0. Read only with `shareAmountOperator`. */
      shareAmountValue?: number | undefined;
    } & (
      | {
          /** 1 to 365. Advocates seen within the last N days. */
          lastSeen?: number | undefined;
          notSeen?: undefined;
          neverSeen?: false | 0 | undefined;
        }
      | {
          lastSeen?: undefined;
          /** 1 to 365. Advocates not seen within the last N days, including those never seen. */
          notSeen?: number | undefined;
          neverSeen?: false | 0 | undefined;
        }
      | {
          lastSeen?: undefined;
          notSeen?: undefined;
          /** Advocates who have never logged in to the board. */
          neverSeen?: Flag | undefined;
        }
    ))
);

export type AdvocateListParams = AdvocateListAllParams &
  Omit<PaginationParams, '_count' | '_order'> & {
    /** 1 to 100; defaults to 25. */
    _count?: number | undefined;
  };

export interface AdvocateGetParams {
  boardId?: string | undefined;
}

export interface InviteAdvocateBase {
  boardId: string;
  /**
   * The id or the name of one of the board's roles; defaults to `contributor`. Ignored with
   * `userId`.
   */
  role?: string | undefined;
  /** A note added to the invitation email. Up to 1024 bytes. */
  message?: string | undefined;
}

/** Invite a brand-new advocate by email. */
export interface NewInviteAdvocateParams extends InviteAdvocateBase {
  email: string;
  /** Up to 32 bytes. Words after the first go to the last name. */
  firstName: string;
  /** Up to 32 bytes. */
  lastName: string;
  /** Option ids by custom field id (`0CF…`), both from `listCustomFields()`. */
  customFields?: Record<string, string> | undefined;
  userId?: undefined;
}

/** Re-invite an existing board advocate by user ID. */
export interface ReInviteAdvocateParams extends InviteAdvocateBase {
  userId: string;
  email?: undefined;
  firstName?: undefined;
  lastName?: undefined;
  customFields?: undefined;
}

export type InviteAdvocateParams = NewInviteAdvocateParams | ReInviteAdvocateParams;

export interface InvitedAdvocateUser {
  Id: string;
  Name: string;
  Email: string;
}

export interface InviteAdvocatesResponse {
  Users: InvitedAdvocateUser[];
}

/** New-invite entry for a bulk request. Requires `firstName` and `lastName`. */
export interface NewBulkInviteAdvocateEntry {
  email: string;
  firstName: string;
  lastName: string;
  /** The id or the name of one of the board's roles; defaults to the board's default role. */
  role?: string | undefined;
  /** Option ids by custom field id (`0CF…`), both from `listCustomFields()`. */
  customFields?: Record<string, string> | undefined;
  userId?: undefined;
}

/** Re-invite entry for a bulk request. Targets an existing board advocate. */
export interface ReBulkInviteAdvocateEntry {
  userId: string;
  email?: undefined;
  firstName?: undefined;
  lastName?: undefined;
  role?: undefined;
  customFields?: undefined;
}

export type BulkInviteAdvocateEntry = NewBulkInviteAdvocateEntry | ReBulkInviteAdvocateEntry;

export interface BulkInviteAdvocatesParams {
  boardId: string;
  /** 1 to 100 entries. */
  users: readonly BulkInviteAdvocateEntry[];
  /** A note added to every invitation email. Up to 1024 bytes. */
  message?: string | undefined;
}

export interface BulkInviteAdvocateError {
  /** 1-based index of the entry in `users`. */
  Id: number;
  Data: Record<string, unknown>;
  ErrorField: string;
  ErrorMessage: string;
}

/**
 * `Users` are the advocates the API accepted, those who were on the board already and got no email
 * included. `Errors` are the entries it refused, by the 1-based index of the entry in `users` (`[]`
 * when it refused none); the call still resolves. A second entry with the same email is left out of
 * both.
 */
export interface BulkInviteAdvocatesResponse {
  Users: InvitedAdvocateUser[];
  Errors: BulkInviteAdvocateError[];
}

/**
 * What to change on a board advocate: the role, custom field answers, or both. `update()` answers
 * 400 when it gets neither and ignores an empty `role`; `bulkUpdate()` returns an entry with
 * neither, or with an empty `role`, in `Errors`.
 */
export type AdvocateChanges =
  | {
      /** A board role id, or a role name (any case). Not empty. */
      role: string;
      /**
       * Option ids keyed by custom field id (`0CF…`); `''` empties an optional field. Fields left
       * out keep their answer. At least one field.
       */
      customFields?: Record<string, string> | undefined;
    }
  | {
      /** A board role id, or a role name (any case). Not empty. */
      role?: string | undefined;
      /**
       * Option ids keyed by custom field id (`0CF…`); `''` empties an optional field. Fields left
       * out keep their answer. At least one field.
       */
      customFields: Record<string, string>;
    };

export type UpdateAdvocateParams = AdvocateChanges & {
  /** The board the advocate is on. */
  boardId: string;
};

export type BulkUpdateAdvocateEntry = AdvocateChanges & {
  /** The advocate's user id. Each may appear once per request. */
  userId: string;
};

export interface BulkUpdateAdvocatesParams {
  /** The board the advocates are on. */
  boardId: string;
  /** 1 to 100 entries. */
  users: readonly BulkUpdateAdvocateEntry[];
}

/**
 * `Users` are the advocates the API updated, and `Errors` the entries it refused, by the 1-based
 * index of the entry in `users` (`[]` when it refused none); the call still resolves. A refused
 * entry is not always untouched: one with "Role updated, but failed to update custom fields" has
 * its new role.
 */
export type BulkUpdateAdvocatesResponse = BulkInviteAdvocatesResponse;

export interface BoardConfig {
  AdvocateLimit: number | null;
  Slug: string;
  Color: string;
  LogoId: string;
  IconId: string;
  BrowserIconID: string;
  /** The logo's URL, or `''`. */
  Logo: string;
  /** The icon's URL, or `''`. */
  Icon: string;
  /** The browser icon's URL, or `''`. */
  BrowserIcon: string;
  LogoPosition: string;
  LogoUsage: Array<'board' | 'email'>;
  DefaultExpiration: string;
  IsLeaderboardEnabled: boolean;
  IsGamificationEnabled: boolean;
  IsApprovalsEnabled: boolean;
  AllowChannelsWithoutApproval: boolean;
  LastLeaderboardActivationDate: string | null;
  IsAnalyticsEnabled: boolean;
  PostAddress: string;
  Terms: string;
  NotificationsEnabled: boolean;
  NotificationsDay: string | null;
  /** Not the time of any email: see `EmailContentNotificationConfig`. */
  NotificationsTimeUTC: number;
  NotificationsHour: number;
  /**
   * When the content email goes out: `Hour` and `Minute` are in each advocate's time zone, or the
   * account's for an advocate without one.
   */
  EmailContentNotificationConfig: {
    IsEnabled: boolean;
    Frequency: string;
    Days: unknown[];
    Hour: number;
    Minute: number;
  };
  SignUpEnabled: boolean;
  /** The email domains that may sign up, lowercased and separated by commas; `''` for any. */
  SignUpDomains: string;
  IsAllowSuggestionsEnabled: boolean;
  IsStoriesEnabled: boolean;
  CanManipulateStoriesFeature: boolean;
  CanManipulateGamificationFeature: boolean;
  IsMessageEditEnabled: boolean;
  /** Only when `IsLeaderboardEnabled`. */
  LeaderboardConfig?: Record<string, unknown>;
  /** Only when `IsLeaderboardEnabled`. */
  DefaultLeaderboardConfig?: Record<string, unknown>;
  /** The enabled channels, separated by commas, such as `FacebookPersonal,LinkedInPersonal`. */
  Channels: string;
  Roles: Array<{
    Id: string;
    Name: string;
    Matrix: Record<string, Record<string, boolean | null>>;
    IsDefaultRole: boolean;
    IsEditable: boolean;
  }>;
  DefaultRole: string;
  /**
   * When the analytics email goes out: `Hour` is in each advocate's time zone, or the account's for
   * an advocate without one.
   */
  AnalyticsNotifications: {
    IsEnabled: boolean;
    Frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly';
    Day: number;
    Hour: number;
    TimeUTC: number;
  };
  ButtonColor: string;
  EmailSenderName: string;
  EmailContentCustomSubject: string;
  EmailAnalyticsCustomSubject: string;
  MaxCustomFieldsCount: number;
  HasAiRephrase: boolean;
  PreselectTopicsByDefault: boolean;
  MessageTone: 'casual' | 'professional';
  IsSlackNotificationsEnabled: boolean;
  StoryFeatureEnabledDate: string;
  WorkflowID: string;
}

export interface BoardCustomField {
  ID: string;
  FieldName: string;
  Description: string;
  IsRequired: boolean;
  IsShownInSelfSignUp: boolean;
  Options: Array<{ ID: string; Value: string }>;
}

export interface Board {
  Config: BoardConfig;
  Created: string;
  Id: string;
  Name: string;
  Status: string;
  UsersCount: number;
  HasPendingMessages: boolean;
  HasTopics: boolean;
  /** Only when the board has custom fields. */
  CustomFields?: BoardCustomField[];
  /** Only from `get()`, and only when the board belongs to a team the API user can see. */
  Teams?: Array<{ Id: string; Name: string }>;
}

export interface StoryMessage {
  Id: string;
  Network: string;
  Message: string;
  Type: string;
  Mentions: { Id: string; Text: string }[];
  /** One alt text per image, in the order of the images; `[]` when there are none. */
  AltTexts: string[];
  LinkTitle: string;
  LinkUrl: string;
  Description: string;
  ImageUrl: string;
  /** `null` or `''` on a message without a video. */
  VideoPreview: string | null;
  /** `null` or `''` on a message without a video. */
  VideoTitle: string | null;
  /** `null` or `''` on a message without a video. */
  VideoSubtitle: string | null;
  PreviewFrame: number | null;
  Media: unknown[];
}

/** The sent LinkedIn post that a repost story shares. */
export interface StoryPostlog {
  Id: string;
  Created: string;
  Modified: string;
  Status: 'success' | 'error' | 'deleted';
  AccountId: string;
  CampaignId: string;
  PostId: string;
  MessageId: string;
  CredentialId: string;
  Network: string;
  GroupId: string;
  GroupName: string;
  RemoteId: string;
  Error: string;
  ErrorCode: string;
  Note: string;
  LinkId: string;
  Clicks: number;
  Converts: number;
  Comments: number;
  NewComments: number;
  Likes: number;
  NextDataUpdate: string;
  LastCommentFound: string;
  RemoteUrl: string;
  UpdateKey: string;
  SDBId: string | null;
  PublishedDate: string | null;
  PrivacyStatus: string | null;
}

/** The LinkedIn profile that published the post a repost story shares. */
export interface StoryRepostAuthor {
  Id: string;
  Name: string;
  DisplayName: string;
  Type: string;
  Network: string;
  NetworkAccountId: string;
  NetworkUsername: string;
  ImageLink: string;
  RemoteUrl: string;
}

/** A story as `stories.get()`, `create()` and `update()` return it. */
export interface Story {
  ID: string;
  Created: string;
  Modified: string;
  AccountId: string;
  CreatedBy: string;
  /** `null` until the story is edited. */
  ModifiedBy: string | null;
  BoardId: string;
  CampaignId: string;
  PublishDate: string;
  ExpirationDate: string;
  IsFeatured: boolean;
  Title: string | null;
  Description: string | null;
  ImageUrl: string | null;
  LinkTitle: string | null;
  LinkUrl: string | null;
  LinkDescription: string | null;
  LinkContent: string | null;
  Type: string;
  /**
   * `draft`, `pending` (waiting for approval), `rejected` or `approved`. An approved story is on
   * the board from `PublishDate` to `ExpirationDate`.
   */
  Status: string;
  /** The LinkedIn post that a repost story shares; `null` on any other story. */
  PostlogId: string | null;
  ShareCount: number;
  AltTexts: string | null;
  VideoTitle: string | null;
  VideoPreview: string | null;
  VideoSubtitle: string | null;
  PreviewFrame: number | null;
  /**
   * While the story is `pending`, the id of its workflow item, not of the workflow; `null`
   * otherwise, and always `null` in `list()`.
   */
  WorkflowId: string | null;
  /** The messages by their id. */
  Messages: Record<string, StoryMessage>;
  /** The media by their id. */
  Media: Record<string, unknown>;
  /** The topics by their id. */
  Topics: Record<string, { Id: string; Name: string }>;
  Tags: Array<{ Id: string; Tag: string }>;
  /** The post that a repost story shares; `null` on any other story. */
  Postlog: StoryPostlog | null;
}

/** A story as `stories.list()` returns it. */
export interface StoryListItem extends Omit<
  Story,
  'Messages' | 'Media' | 'Topics' | 'Tags' | 'Postlog'
> {
  Messages: StoryMessage[];
  Media: unknown[];
  /** The names of the topics. */
  Topics: string[];
  /** The names of the tags. */
  Tags: string[];
  /** Always `[]`; `stories.get()` has the post of a repost story. */
  Postlog: [];
  /** `Status`, with an approved story told apart by its publish and expiration dates. */
  PreviewStatus: 'draft' | 'pending' | 'rejected' | 'scheduled' | 'published' | 'expired';
  /** `null` on a story that is not a repost. */
  ResharePostAuthor: StoryRepostAuthor | null;
  /** The last advocates who shared the story, up to four. Only with `boardId`. */
  SharedBy?: Array<{ Id: string; Name: string; PictureUrl: string | null; Email: string }>;
}

export interface StoryListParams {
  boardId?: string | undefined;
  /** `scheduled`, `published` and `expired` match approved stories only. */
  status?: 'draft' | 'scheduled' | 'published' | 'expired' | undefined;
  /**
   * `pending` and `rejected` match the story's `Status`; `approved` only the stories approved in a
   * workflow.
   */
  approveStatus?: 'pending' | 'rejected' | 'approved' | undefined;
  /** Up to 100 user ids, as a list or separated by commas. An unknown id is a 400. */
  createdBy?: string | readonly string[] | undefined;
  /** Up to 100 topic ids, as a list or separated by commas. An unknown id is a 400. */
  topicIds?: string | readonly string[] | undefined;
  /** Tag ids separated by commas. An unknown id matches nothing. */
  tagIds?: string | undefined;
  /** `true` for featured stories only, `false` for the others. */
  isFeatured?: Flag | undefined;
  /** `true` for repost stories only, `false` for the others. */
  isRepost?: Flag | undefined;
  /** Text in the title or description. */
  q?: string | undefined;
  _page?: number | undefined;
  /** 1 to 100; defaults to 20. */
  _count?: number | undefined;
  /**
   * `created`, `publishDate`, `expirationDate`, `shareCount` or `isFeatured`, optionally followed
   * by `,0` (descending, the default) or `,1` (ascending). Without `_order` stories come newest
   * `publishDate` first.
   */
  _order?:
    | `${'created' | 'publishDate' | 'expirationDate' | 'shareCount' | 'isFeatured'}${'' | ',0' | ',1'}`
    | undefined;
}

export interface CreateNormalStoryParams {
  /** Defaults to the account's oldest active board. */
  boardId?: string | undefined;
  /** Up to 1024 bytes. `''` with `link` takes the title of the page. */
  title: string;
  /** Up to 1024 bytes. `''` with `link` takes the description of the page. */
  description: string;
  campaignId: string;
  /**
   * Media ids separated by commas. With `link` only the first counts: a still image, shown in place
   * of the image of the page.
   */
  mediaIds?: string | undefined;
  link?: string | undefined;
  /** Up to 15 message ids separated by commas, for the advocates to share. */
  messageIds?: string | undefined;
  /** Topic ids separated by commas. Required when the board has topics. */
  topicIds?: string | undefined;
  tagIds?: string | undefined;
  /**
   * Tag names; the API creates the ones it does not know when the caller may create tags. Up to 100
   * names of up to 64 characters. Send either `tags` or `tagIds`: both non-empty is a 400, and with
   * `tags: []` the API ignores `tagIds`.
   */
  tags?: readonly string[] | undefined;
  /** Unix time in seconds, not milliseconds. Defaults to now. */
  publishDatetime?: number | undefined;
  /**
   * Unix time in seconds, not milliseconds. Defaults to the board's own expiration period, counted
   * from `publishDatetime`.
   */
  expirationDatetime?: number | undefined;
  isDraft?: Flag | undefined;
  isFeatured?: Flag | undefined;
  workflowId?: string | undefined;
  /** Not allowed on a normal story. Provide `postlogId` to create a repost story instead. */
  postlogId?: undefined;
}

export interface CreateRepostStoryParams {
  /**
   * Id of the postlog of a sent LinkedIn post. Creates the story as a repost (`Type` is
   * `post-attachment`). Without `description` the story takes the text of the post, without
   * `campaignId` the account's default advocacy campaign, and without `title` it has none. The API
   * ignores `link`, `mediaIds` and `messageIds`.
   */
  postlogId: string;
  /** Defaults to the account's oldest active board. */
  boardId?: string | undefined;
  title?: string | undefined;
  description?: string | undefined;
  campaignId?: string | undefined;
  /** Topic ids separated by commas. Required when the board has topics. */
  topicIds?: string | undefined;
  tagIds?: string | undefined;
  /**
   * Tag names; the API creates the ones it does not know when the caller may create tags. Up to 100
   * names of up to 64 characters. Send either `tags` or `tagIds`: both non-empty is a 400, and with
   * `tags: []` the API ignores `tagIds`.
   */
  tags?: readonly string[] | undefined;
  /** Unix time in seconds, not milliseconds. Defaults to now. */
  publishDatetime?: number | undefined;
  /**
   * Unix time in seconds, not milliseconds. Defaults to the board's own expiration period, counted
   * from `publishDatetime`.
   */
  expirationDatetime?: number | undefined;
  isDraft?: Flag | undefined;
  isFeatured?: Flag | undefined;
  workflowId?: string | undefined;
  /**
   * Creates messages for the advocates in the background. Send `title` too: without one no messages
   * are created.
   */
  generateMessages?: Flag | undefined;
}

export type CreateStoryParams = CreateNormalStoryParams | CreateRepostStoryParams;

/**
 * `''` leaves `title` or `description` as it was. It removes `link`, `mediaIds`, `messageIds`,
 * `topicIds` or `tagIds` from the story.
 */
export interface UpdateStoryParams {
  /**
   * Leave it out: it does not move the story, and with it `topicIds` is required when that board
   * has topics.
   */
  boardId?: string | undefined;
  /** Up to 1024 bytes. */
  title?: string | undefined;
  /** Up to 1024 bytes. */
  description?: string | undefined;
  campaignId?: string | undefined;
  /** Media ids separated by commas, replacing the story's media. */
  mediaIds?: string | undefined;
  /** Send `title` and `description` with it, or the texts of the page replace them. */
  link?: string | undefined;
  /** Up to 15 message ids separated by commas, replacing the story's messages. */
  messageIds?: string | undefined;
  /** Topic ids separated by commas, replacing the story's topics. */
  topicIds?: string | undefined;
  /** Tag ids separated by commas, replacing the story's tags; `''` removes them all. */
  tagIds?: string | undefined;
  /**
   * Tag names, replacing the story's tags; `[]` removes them all. The API creates the ones it does
   * not know when the caller may create tags. Up to 100 names of up to 64 characters. Send either
   * `tags` or `tagIds`: both non-empty is a 400, and with `tags: []` the API ignores `tagIds`.
   */
  tags?: readonly string[] | undefined;
  /** Unix time in seconds, not milliseconds. */
  publishDatetime?: number | undefined;
  /** Unix time in seconds, not milliseconds. */
  expirationDatetime?: number | undefined;
  /**
   * `true` turns the story into a draft, `false` publishes it. Leave it out to keep the status.
   */
  isDraft?: Flag | undefined;
  isFeatured?: Flag | undefined;
  /** Send `isDraft: false` with it to send the story for approval. */
  workflowId?: string | undefined;
}

export interface CreateBoardMessageParams {
  boardId: string;
  messageId: string;
  /** `YYYY-MM-DD HH:MM:SS`, UTC; defaults to now. */
  startDate?: string | undefined;
  /** `YYYY-MM-DD HH:MM:SS`, UTC; defaults to six months from now. */
  expireDate?: string | undefined;
  important?: Flag | undefined;
  /**
   * Up to 100 ids of this board's topics, separated by commas. They replace the topics the message
   * has on the board; without them it keeps those. After a 400 over the topics, send the call again
   * with valid ids, or call `delete()` to take the message off the board.
   */
  topicIds?: string | undefined;
}

export interface DeleteBoardMessageParams {
  boardId: string;
  messageId: string;
}

export interface Topic {
  Id: string;
  Name: string;
  BoardId: string;
  Used: number;
  Subscribers: number;
  LastUsedDate: string;
  CustomFields: Array<{
    FieldId: string;
    FieldName: string;
    Options: Array<{ ID: string; Value: string }>;
  }>;
}

/**
 * A board topic, the answer to `topics.create()` and `topics.update()`. After `update()`, `Name`
 * is the new name and `Modified` is still the time of the previous change.
 */
export interface BoardTopic {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  BoardId: string;
  CreatedBy: string;
  Name: string;
  Color: string;
  Texture: string;
  Position: number;
  LastUsedDate: string;
}

export interface TopicListParams {
  q?: string | undefined;
  boardId?: string | undefined;
  _page?: number | undefined;
  /** 1 to 1000; defaults to 25. */
  _count?: number | undefined;
  /**
   * `id`, `name`, `used`, `subscribers`, `lastUsed` or `created`, optionally followed by `,0`
   * (descending, the default) or `,1` (ascending). Defaults to `created,0`, newest first.
   */
  _order?:
    | `${'id' | 'name' | 'used' | 'subscribers' | 'lastUsed' | 'created'}${'' | ',0' | ',1'}`
    | undefined;
}

export interface CreateTopicParams {
  boardId: string;
  /** Up to 100 bytes. */
  name: string;
}

export interface UpdateTopicParams {
  /** Up to 100 bytes. */
  name: string;
}

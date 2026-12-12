import type { PaginationParams } from './common.js';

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
  Picture: string | null;
  Type: string;
  Media: unknown | null;
  StartDateTime: string;
  EndDateTime: string;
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
  LastBoardLogin: string;
  Timezone: string;
  Profiles: AdvocateProfile[];
  /** The active boards the advocate is on; `[]` when none. */
  Boards: Array<{ Id: string; Name: string }>;
  /** The board's topics the advocate follows. */
  Topics?: Array<{ Id: string; Name: string }>;
  /** The advocate's latest share on the board, or `[]`. */
  LatestShares?: AdvocateShare[];
  /**
   * With leaderboards on for the board, the advocate's rank on each leaderboard they are on (`[]`
   * when none); otherwise the advocate's monthly rank by shares and by clicks.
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
 * An advocate's monthly rank by shares and by clicks on a board without leaderboards. A score with
 * no activity is `[]` or `null`, depending on the account's leaderboard version.
 */
export interface AdvocateRanks {
  share: { Rank: number; TotalRanks: number; Metric: number } | [] | null;
  click: { Rank: number; TotalRanks: number; Metric: number } | [] | null;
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

/** A board custom field and the advocate's answer, as `advocates.get()` and `update()` return it. */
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
  /** Without `boardId`, from one of the advocate's boards. */
  LastSeen: string;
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
   * `name`, `email`, `lastboardlogin`, `lastseen`, `shares` or `role`, or with `boardId` the id
   * of one of the board's custom fields (`0CF…`), optionally followed by `,0` (descending) or `,1`
   * (ascending, the default). Defaults to `name,1`. The API sorts by name, ascending, for a key it
   * does not know.
   */
  _order?: `${'name' | 'email' | 'lastboardlogin' | 'lastseen' | 'shares' | 'role' | `0CF${string}`}${'' | ',0' | ',1'}`;
  /** Advocates whose name or email contains this text. Up to 1000 characters. */
  q?: string;
  /** @deprecated Use `q`, which matches the name as well. The API reads `email` only without `q`. */
  email?: string;
} & (
  | {
      /**
       * Scope results to a specific board. The other filters need it, and it adds the board's
       * custom fields as `_order` keys and `CustomFields`, `BoardJoinDate`, `AgentId` and
       * `AdvocateBoardAgentPostMode` to each row.
       */
      boardId?: undefined;
      role?: never;
      customFields?: never;
      leaderboard?: never;
      lastSeen?: never;
      notSeen?: never;
      neverSeen?: never;
      sharesPeriod?: never;
      shareAmountOperator?: never;
      shareAmountValue?: never;
    }
  | ({
      /**
       * Scope results to a specific board. The other filters need it, and it adds the board's
       * custom fields as `_order` keys and `CustomFields`, `BoardJoinDate`, `AgentId` and
       * `AdvocateBoardAgentPostMode` to each row.
       */
      boardId: string;
      /**
       * A board role id, or several to match any of them. The built-in roles are `champion`,
       * `contributor` and `advocate`; a custom role goes by its id, not its name.
       */
      role?: string | string[];
      /**
       * Option ids keyed by custom field id (`0CF…`). A field matches its option, any of several,
       * or `none` for advocates without an answer; every field sent must match.
       */
      customFields?: Record<string, string | string[]>;
      /** A leaderboard id, several to match any of them, or `none` for advocates on no leaderboard. */
      leaderboard?: string | string[];
      /** 1 to 365; defaults to 30. The days each advocate's `Shares` counts. */
      sharesPeriod?: number;
      /** Keeps the advocates whose `Shares` compares so with `shareAmountValue`. */
      shareAmountOperator?: AdvocateShareAmountOperator;
      /** Defaults to 0. Read only with `shareAmountOperator`. */
      shareAmountValue?: number;
    } & (
      | {
          /** 1 to 365. Advocates seen within the last N days. */
          lastSeen?: number;
          notSeen?: undefined;
          neverSeen?: false;
        }
      | {
          lastSeen?: undefined;
          /** 1 to 365. Advocates not seen within the last N days, including those never seen. */
          notSeen?: number;
          neverSeen?: false;
        }
      | {
          lastSeen?: undefined;
          notSeen?: undefined;
          /** Advocates who have never logged in to the board. */
          neverSeen?: boolean;
        }
    ))
);

export type AdvocateListParams = AdvocateListAllParams &
  Omit<PaginationParams, '_count' | '_order'> & {
    /** 1 to 100; defaults to 25. */
    _count?: number;
  };

export interface AdvocateGetParams {
  boardId?: string;
}

export interface InviteAdvocateBase {
  /** Required. Board to invite the advocate to. */
  boardId: string;
  /** Board role for the new invite. Ignored for re-invite. */
  role?: string;
  /** Optional note attached to the invite. */
  message?: string;
}

/** Invite a brand-new advocate by email. */
export interface NewInviteAdvocateParams extends InviteAdvocateBase {
  /** Required for a new invite. */
  email: string;
  /** Required for a new invite. */
  firstName: string;
  /** Required for a new invite. */
  lastName: string;
  /** Optional advocate custom field values, keyed by field ID. */
  customFields?: Record<string, string>;
  userId?: never;
}

/** Re-invite an existing board advocate by user ID. */
export interface ReInviteAdvocateParams extends InviteAdvocateBase {
  /** Required for a re-invite. Must already be an advocate on the board. */
  userId: string;
  email?: never;
  firstName?: never;
  lastName?: never;
  customFields?: never;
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
  /** Board role for the new invite. */
  role?: string;
  /** Optional advocate custom field values, keyed by field ID. */
  customFields?: Record<string, string>;
  userId?: never;
}

/** Re-invite entry for a bulk request. Targets an existing board advocate. */
export interface ReBulkInviteAdvocateEntry {
  userId: string;
  email?: never;
  firstName?: never;
  lastName?: never;
  role?: never;
  customFields?: never;
}

export type BulkInviteAdvocateEntry =
  | NewBulkInviteAdvocateEntry
  | ReBulkInviteAdvocateEntry;

export interface BulkInviteAdvocatesParams {
  /** Required. Board to invite advocates to. */
  boardId: string;
  /** Required. Array of 1–100 invite entries. */
  users: BulkInviteAdvocateEntry[];
  /** Optional note applied to all invites and re-invites in the batch. */
  message?: string;
}

export interface BulkInviteAdvocateError {
  /** 1-based index of the entry in `users`. */
  Id: number;
  Data: Record<string, unknown>;
  ErrorField: string;
  ErrorMessage: string;
}

/**
 * `Users` are the advocates the API invited or invited again, and `Errors` the entries it refused,
 * by the 1-based index of the entry in `users` (`[]` when it refused none); the call still resolves.
 */
export interface BulkInviteAdvocatesResponse {
  Users: InvitedAdvocateUser[];
  Errors: BulkInviteAdvocateError[];
}

/**
 * What to change on a board advocate: the role, custom field answers, or both. The API answers
 * 400 to an update with neither, and counts an empty `role` or `customFields` as not sent.
 */
export type AdvocateChanges =
  | {
      /** A board role id, or a role name (any case). Not empty. */
      role: string;
      /**
       * Option ids keyed by custom field id (`0CF…`); `''` empties an optional field. Fields left
       * out keep their answer. At least one field.
       */
      customFields?: Record<string, string>;
    }
  | {
      /** A board role id, or a role name (any case). Not empty. */
      role?: string;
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
  users: BulkUpdateAdvocateEntry[];
}

/**
 * `Users` are the advocates the API updated, and `Errors` the entries it refused, by the 1-based
 * index of the entry in `users` (`[]` when it refused none); the call still resolves. A refused
 * entry is not always untouched: one with "Role updated, but failed to update custom fields" has
 * its new role.
 */
export interface BulkUpdateAdvocatesResponse {
  Users: InvitedAdvocateUser[];
  Errors: BulkInviteAdvocateError[];
}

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
  /** The hour of the content email, UTC. */
  NotificationsTimeUTC: number;
  NotificationsHour: number;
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
    Matrix: Record<string, Record<string, boolean>>;
    IsDefaultRole: boolean;
    IsEditable: boolean;
  }>;
  DefaultRole: string;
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
  /** Only from `get()`, and only when the board belongs to a team. */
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
  /** `null` on a message without a video. */
  VideoPreview: string | null;
  /** `null` on a message without a video. */
  VideoTitle: string | null;
  /** `null` on a message without a video. */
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
  Status: string;
  /** The LinkedIn post that a repost story shares; `null` on any other story. */
  PostlogId: string | null;
  ShareCount: number;
  AltTexts: string | null;
  VideoTitle: string | null;
  VideoPreview: string | null;
  VideoSubtitle: string | null;
  PreviewFrame: number | null;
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
  /** Always `[]`: only `stories.get()` has the post of a repost story. */
  Postlog: [];
  /** `Status`, with an approved story told apart by its publish and expiration dates. */
  PreviewStatus: 'draft' | 'pending' | 'rejected' | 'scheduled' | 'published' | 'expired';
  /** `null` on a story that is not a repost. */
  ResharePostAuthor: StoryRepostAuthor | null;
  /** The last advocates who shared the story, up to four. Only with `boardId`. */
  SharedBy?: Array<{ Id: string; Name: string; PictureUrl: string | null; Email: string }>;
}

export interface StoryListParams {
  boardId?: string;
  /** `scheduled`, `published` and `expired` match approved stories only. */
  status?: 'draft' | 'scheduled' | 'published' | 'expired';
  approveStatus?: 'pending' | 'rejected' | 'approved';
  /** Up to 100 user ids, as a list or separated by commas. An unknown id is a 400. */
  createdBy?: string | string[];
  /** Up to 100 topic ids, as a list or separated by commas. An unknown id is a 400. */
  topicIds?: string | string[];
  /** Tag ids separated by commas. An unknown id matches nothing. */
  tagIds?: string;
  /** `true` for featured stories only, `false` for the others. */
  isFeatured?: boolean;
  /** `true` for repost stories only, `false` for the others. */
  isRepost?: boolean;
  /** Text in the title or description. Up to 255 characters. */
  q?: string;
  _page?: number;
  /** 1 to 100; defaults to 20. */
  _count?: number;
  /**
   * `created`, `publishDate`, `expirationDate`, `shareCount` or `isFeatured`, optionally followed by
   * `,0` (descending, the default) or `,1` (ascending). Without `_order` stories come newest
   * `publishDate` first.
   */
  _order?: `${'created' | 'publishDate' | 'expirationDate' | 'shareCount' | 'isFeatured'}${'' | ',0' | ',1'}`;
}

export interface CreateNormalStoryParams {
  boardId?: string;
  title: string;
  description: string;
  campaignId: string;
  mediaIds?: string;
  link?: string;
  messageIds?: string;
  topicIds?: string;
  tagIds?: string;
  /**
   * Tag names; the API creates the ones it does not know when the caller may create tags. Up to 100
   * names of up to 64 characters. Send either `tags` or `tagIds`: both non-empty is a 400. An empty
   * list sends nothing, so use `tagIds: ''` to clear the tags.
   */
  tags?: string[];
  /** Unix time in seconds, not milliseconds. */
  publishDatetime?: number;
  /** Unix time in seconds, not milliseconds. */
  expirationDatetime?: number;
  isDraft?: boolean;
  isFeatured?: boolean;
  workflowId?: string;
  /** Not allowed on a normal story. Provide `postlogId` to create a repost story instead. */
  postlogId?: never;
}

export interface CreateRepostStoryParams {
  /**
   * Postlog ID of a LinkedIn post to repost. Creates the story as a repost
   * (`type: post-attachment`). `title`/`description`/`campaignId` are optional and
   * auto-derived; `link`, `mediaIds`, and `messageIds` are ignored by the API.
   */
  postlogId: string;
  boardId?: string;
  title?: string;
  description?: string;
  campaignId?: string;
  topicIds?: string;
  tagIds?: string;
  /**
   * Tag names; the API creates the ones it does not know when the caller may create tags. Up to 100
   * names of up to 64 characters. Send either `tags` or `tagIds`: both non-empty is a 400. An empty
   * list sends nothing, so use `tagIds: ''` to clear the tags.
   */
  tags?: string[];
  /** Unix time in seconds, not milliseconds. */
  publishDatetime?: number;
  /** Unix time in seconds, not milliseconds. */
  expirationDatetime?: number;
  isDraft?: boolean;
  isFeatured?: boolean;
  workflowId?: string;
  /** Automatically create advocate messages in the background for the repost. */
  generateMessages?: boolean;
}

export type CreateStoryParams = CreateNormalStoryParams | CreateRepostStoryParams;

export interface UpdateStoryParams {
  boardId?: string;
  title?: string;
  description?: string;
  campaignId?: string;
  mediaIds?: string;
  link?: string;
  messageIds?: string;
  topicIds?: string;
  tagIds?: string;
  /**
   * Tag names; the API creates the ones it does not know when the caller may create tags. Up to 100
   * names of up to 64 characters. Send either `tags` or `tagIds`: both non-empty is a 400. An empty
   * list sends nothing, so use `tagIds: ''` to clear the tags.
   */
  tags?: string[];
  /** Unix time in seconds, not milliseconds. */
  publishDatetime?: number;
  /** Unix time in seconds, not milliseconds. */
  expirationDatetime?: number;
  isDraft?: boolean;
  isFeatured?: boolean;
  workflowId?: string;
}

export interface CreateBoardMessageParams {
  boardId: string;
  messageId: string;
  /** `YYYY-MM-DD HH:MM:SS`; defaults to now. */
  startDate?: string;
  /** `YYYY-MM-DD HH:MM:SS`; defaults to six months from now. */
  expireDate?: string;
  important?: 0 | 1;
  topicIds?: string;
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
  q?: string;
  boardId?: string;
  _page?: number;
  /** 1 to 1000; defaults to 25. */
  _count?: number;
  /**
   * `id`, `name`, `used`, `subscribers`, `lastUsed` or `created`, optionally followed by `,0`
   * (descending) or `,1` (ascending). Defaults to `created,0`, newest first.
   */
  _order?: `${'id' | 'name' | 'used' | 'subscribers' | 'lastUsed' | 'created'}${'' | ',0' | ',1'}`;
}

export interface CreateTopicParams {
  boardId: string;
  name: string;
}

export interface UpdateTopicParams {
  name: string;
}

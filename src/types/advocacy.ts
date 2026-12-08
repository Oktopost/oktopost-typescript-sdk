import type { BaseApiResponse, PaginationParams } from './common.js';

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
  Profiles: AdvocateProfile[];
  BoardIds: string[];
  Topics?: string[];
  LatestShares?: AdvocateShare[];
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

export interface AdvocateListParams extends Omit<PaginationParams, '_order'> {
  /**
   * `name`, `email`, `lastboardlogin`, `lastseen`, `shares` or `role`, or with `boardId` the id
   * of one of the board's custom fields (`0CF…`), optionally followed by `,0` (descending) or `,1`
   * (ascending, the default). Defaults to `name,1`. The API sorts by name, ascending, for a key it
   * does not know.
   */
  _order?: `${'name' | 'email' | 'lastboardlogin' | 'lastseen' | 'shares' | 'role' | `0CF${string}`}${'' | ',0' | ',1'}`;
  email?: string;
  /**
   * Scope results to a specific board. Enables the activity filters below and the board's custom
   * fields as `_order` keys, and adds `CustomFields`, `BoardJoinDate`, `AgentId` and
   * `AdvocateBoardAgentPostMode` to each row.
   */
  boardId?: string;
  /** Integer (1–365). Return advocates seen within the last N days. Requires `boardId`. */
  lastSeen?: number;
  /** Integer (1–365). Return advocates NOT seen within the last N days. Requires `boardId`. */
  notSeen?: number;
  /** Return advocates who have never logged in to the board. Requires `boardId`. */
  neverSeen?: boolean;
}

export interface AdvocateGetParams {
  boardId?: string;
}

interface InviteAdvocateBase {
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

export interface InviteAdvocatesResponse extends BaseApiResponse {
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

export interface BulkInviteAdvocatesResponse {
  Result: boolean;
  Users: InvitedAdvocateUser[];
  Errors?: BulkInviteAdvocateError[];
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
  LinkTitle: string;
  LinkUrl: string;
  Description: string;
  ImageUrl: string;
  VideoPreview: string;
  VideoTitle: string;
  VideoSubtitle: string;
  Media: unknown[];
}

export interface Story {
  ID: string;
  Created: string;
  Modified: string;
  AccountId: string;
  CreatedBy: string;
  ModifiedBy: string;
  BoardId: string;
  CampaignId: string;
  PublishDate: string;
  ExpirationDate: string;
  IsFeatured: boolean;
  Title: string | null;
  Description: string;
  ImageUrl: string | null;
  LinkTitle: string | null;
  LinkUrl: string | null;
  LinkDescription: string | null;
  LinkContent: string | null;
  Type: string;
  Status: string;
  /** Present on repost stories created from a LinkedIn post. */
  PostlogId?: string;
  ShareCount: number;
  AltTexts: string | null;
  VideoTitle: string | null;
  VideoPreview: string | null;
  VideoSubtitle: string | null;
  PreviewFrame: number | null;
  WorkflowId: string | null;
  Messages: StoryMessage[];
  Media: unknown[];
  Topics: string[];
  Tags: string[];
}

export interface StoryListParams {
  boardId?: string;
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
  publishDatetime?: number;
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
  publishDatetime?: number;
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
  publishDatetime?: number;
  expirationDatetime?: number;
  isDraft?: boolean;
  isFeatured?: boolean;
  workflowId?: string;
}

export interface AddBoardMessageParams {
  boardId: string;
  messageId: string;
  startDate?: string;
  expireDate?: string;
  important?: 0 | 1;
  topicIds?: string;
}

export interface RemoveBoardMessageParams {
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

declare class AccountNamespace {
  readonly users: UsersResource;
  readonly teams: TeamsResource;
  readonly teamEntities: TeamEntitiesResource;
  readonly socialProfiles: SocialProfilesResource;
  readonly cnames: CnamesResource;
  readonly conversionTags: ConversionTagsResource;
  readonly notifications: NotificationsResource;
  readonly integrations: IntegrationsResource;
  constructor(httpClient: BaseHttpClient);
}
declare class AdvocacyNamespace {
  readonly advocates: AdvocatesResource;
  readonly boards: BoardsResource;
  readonly stories: StoriesResource;
  readonly boardMessages: BoardMessagesResource;
  readonly topics: TopicsResource;
  constructor(httpClient: BaseHttpClient);
}
interface Advocate {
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
  Boards: Array<{
    Id: string;
    Name: string;
  }>;
  Topics?: Array<{
    Id: string;
    Name: string;
  }>;
  LatestShares?: AdvocateShare[];
  Leaderboard?: AdvocateLeaderboardRank[] | AdvocateRanks;
  CustomFields?: AdvocateCustomFieldAnswer[];
  Agent?: AdvocateAgent | null;
}
interface AdvocateAgent {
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
  AdvocateBoardAgentSettings: Record<string, unknown> | null;
}
type AdvocateChanges =
  | {
      role: string;
      customFields?: Record<string, string> | undefined;
    }
  | {
      role?: string | undefined;
      customFields: Record<string, string>;
    };
interface AdvocateCustomField {
  FieldId: string;
  FieldName: string;
  IsRequired: boolean;
  Option:
    | {
        ID: string;
        Value: string;
      }
    | {
        ID?: undefined;
        Value?: undefined;
      };
}
interface AdvocateCustomFieldAnswer {
  FieldId: string;
  FieldName: string;
  IsRequired: boolean;
  Options: Array<{
    ID: string;
    Value: string;
  }>;
}
interface AdvocateGetParams {
  boardId?: string | undefined;
}
interface AdvocateLeaderboardRank {
  Id: string;
  Name: string;
  Period: 'weekly' | 'monthly' | 'quarterly';
  Points: number;
  Rank: number;
  TotalRanks: number;
}
type AdvocateListAllParams = {
  _order?:
    | `${'name' | 'email' | 'lastboardlogin' | 'lastseen' | 'shares' | 'role'}${'' | ',0' | ',1'}`
    | undefined;
  q?: string | undefined;
  email?: string | undefined;
} & (
  | {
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
      boardId: string;
      role?: string | readonly string[] | undefined;
      customFields?: Record<string, string | readonly string[]> | undefined;
      leaderboard?: string | readonly string[] | undefined;
      sharesPeriod?: number | undefined;
      shareAmountOperator?: AdvocateShareAmountOperator | undefined;
      shareAmountValue?: number | undefined;
    } & (
      | {
          lastSeen?: number | undefined;
          notSeen?: undefined;
          neverSeen?: false | 0 | undefined;
        }
      | {
          lastSeen?: undefined;
          notSeen?: number | undefined;
          neverSeen?: false | 0 | undefined;
        }
      | {
          lastSeen?: undefined;
          notSeen?: undefined;
          neverSeen?: Flag | undefined;
        }
    ))
);
interface AdvocateListItem {
  Email: string;
  Id: string;
  LastBoardLogin: string;
  Name: string;
  PictureUrl: string | null;
  LastSeen: string;
  Shares: number;
  RoleId: string;
  Role: string;
  CustomFields?: AdvocateCustomField[];
  BoardJoinDate?: string;
  AgentId?: string | null;
  AdvocateBoardAgentPostMode?: 'review' | 'automated' | null;
  Leaderboards: Array<{
    Id: string;
    Name: string;
    DefaultDateRange: 'weekly' | 'monthly' | 'quarterly';
  }>;
}
type AdvocateListParams = AdvocateListAllParams &
  Omit<PaginationParams, '_count' | '_order'> & {
    _count?: number | undefined;
  };
interface AdvocateProfile {
  Id: string;
  Created: string;
  Name: string;
  Status: string;
  Network: string;
  ImageLink: string;
  NetworkUsername: string;
}
interface AdvocateRanks {
  share: {
    Rank: number;
    TotalRanks: number;
    Metric: number;
  } | null;
  click: {
    Rank: number;
    TotalRanks: number;
    Metric: number;
  } | null;
}
interface AdvocateShare {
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
  Media?: string;
  StartDateTime: string;
  EndDateTime?: string;
  Status: string;
  Source: string;
  TargetGeo: string;
}
type AdvocateShareAmountOperator = '==' | '!=' | '>' | '>=' | '<' | '<=';
declare class AdvocatesResource extends BaseResource {
  get(id: string, params?: AdvocateGetParams, options?: CallOptions): Promise<Advocate>;
  list(params?: AdvocateListParams, options?: CallOptions): Promise<Page<AdvocateListItem>>;
  listAll(
    params?: AdvocateListAllParams,
    options?: CallOptions,
  ): AsyncGenerator<AdvocateListItem, void, undefined>;
  invite(params: InviteAdvocateParams, options?: CallOptions): Promise<InviteAdvocatesResponse>;
  bulkInvite(
    params: BulkInviteAdvocatesParams,
    options?: CallOptions,
  ): Promise<BulkInviteAdvocatesResponse>;
  update(id: string, params: UpdateAdvocateParams, options?: CallOptions): Promise<Advocate>;
  bulkUpdate(
    params: BulkUpdateAdvocatesParams,
    options?: CallOptions,
  ): Promise<BulkUpdateAdvocatesResponse>;
  listCustomFields(boardId: string, options?: CallOptions): Promise<BoardCustomField[]>;
  delete(id: string, boardId: string, options?: CallOptions): Promise<void>;
}
declare class AnalyticsNamespace {
  readonly postAnalytics: PostAnalyticsResource;
  readonly followers: FollowersResource;
  readonly clicks: ClicksResource;
  readonly exports: ExportsResource;
  readonly dashboards: DashboardsResource;
  constructor(httpClient: BaseHttpClient);
}
declare class ApprovalsNamespace {
  readonly workflows: WorkflowsResource;
  readonly workflowSteps: WorkflowStepsResource;
  readonly workflowItems: WorkflowItemsResource;
  readonly workflowItemNotes: WorkflowItemNotesResource;
  constructor(httpClient: BaseHttpClient);
}
interface ApproveRejectParams {
  note?: string | undefined;
  stepId?: string | undefined;
}
interface AssignConversationParams {
  assignee_id: string;
  note?: string | undefined;
}
declare class BaseHttpClient {
  #private;
  get<T>(path: string, query?: object, options?: CallOptions): Promise<T>;
  post<T>(path: string, body?: object, options?: CallOptions): Promise<T>;
  put<T>(path: string, query?: object, options?: CallOptions): Promise<T>;
  delete<T>(path: string, query?: object, options?: CallOptions): Promise<T>;
  request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>;
}
declare abstract class BaseResource {
  #private;
  constructor(httpClient: BaseHttpClient);
}
interface Board {
  Config: BoardConfig;
  Created: string;
  Id: string;
  Name: string;
  Status: string;
  UsersCount: number;
  HasPendingMessages: boolean;
  HasTopics: boolean;
  CustomFields?: BoardCustomField[];
  Teams?: Array<{
    Id: string;
    Name: string;
  }>;
}
interface BoardConfig {
  AdvocateLimit: number | null;
  Slug: string;
  Color: string;
  LogoId: string;
  IconId: string;
  BrowserIconID: string;
  Logo: string;
  Icon: string;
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
  SignUpDomains: string;
  IsAllowSuggestionsEnabled: boolean;
  IsStoriesEnabled: boolean;
  CanManipulateStoriesFeature: boolean;
  CanManipulateGamificationFeature: boolean;
  IsMessageEditEnabled: boolean;
  LeaderboardConfig?: Record<string, unknown>;
  DefaultLeaderboardConfig?: Record<string, unknown>;
  Channels: string;
  Roles: Array<{
    Id: string;
    Name: string;
    Matrix: Record<string, Record<string, boolean | null>>;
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
interface BoardCustomField {
  ID: string;
  FieldName: string;
  Description: string;
  IsRequired: boolean;
  IsShownInSelfSignUp: boolean;
  Options: Array<{
    ID: string;
    Value: string;
  }>;
}
declare class BoardMessagesResource extends BaseResource {
  create(params: CreateBoardMessageParams, options?: CallOptions): Promise<void>;
  delete(params: DeleteBoardMessageParams, options?: CallOptions): Promise<void>;
}
interface BoardTopic {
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
declare class BoardsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Board>;
  list(options?: CallOptions): Promise<Page<Board>>;
  listAll(options?: CallOptions): AsyncGenerator<Board, void, undefined>;
}
type BulkInviteAdvocateEntry = NewBulkInviteAdvocateEntry | ReBulkInviteAdvocateEntry;
interface BulkInviteAdvocateError {
  Id: number;
  Data: Record<string, unknown>;
  ErrorField: string;
  ErrorMessage: string;
}
interface BulkInviteAdvocatesParams {
  boardId: string;
  users: readonly BulkInviteAdvocateEntry[];
  message?: string | undefined;
}
interface BulkInviteAdvocatesResponse {
  Users: InvitedAdvocateUser[];
  Errors: BulkInviteAdvocateError[];
}
type BulkUpdateAdvocateEntry = AdvocateChanges & {
  userId: string;
};
interface BulkUpdateAdvocatesParams {
  boardId: string;
  users: readonly BulkUpdateAdvocateEntry[];
}
type BulkUpdateAdvocatesResponse = BulkInviteAdvocatesResponse;
interface CalendarCampaign {
  Color: string;
  Id: string;
  Name: string;
  Status: string;
}
interface CalendarCommentLog {
  Id: string;
  CommentId: string;
  PostId: string;
  PostlogId: string;
  CredentialId: string | null;
  Network: string;
  Status: 'success' | 'error';
  RemoteId: string | null;
  PublishedDate: string | null;
}
interface CalendarCredential {
  BoardOnly: number;
  DisplayName: string;
  ExpiresOn: string;
  Id: string;
  ImageLink: string;
  IsHidden: number;
  Name: string;
  Network: string;
  NetworkAccountId: string;
  NetworkUsername: string;
  ParentCredentialId: string;
  Status: string;
}
declare class CalendarCustomEventsResource extends BaseResource {
  list(
    params?: CustomCalendarEventListParams,
    options?: CallOptions,
  ): Promise<Page<CustomCalendarEvent>>;
  listAll(
    params?: Omit<CustomCalendarEventListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<CustomCalendarEvent, void, undefined>;
  get(id: string, options?: CallOptions): Promise<CustomCalendarEvent>;
  create(
    params: CreateCustomCalendarEventParams,
    options?: CallOptions,
  ): Promise<CustomCalendarEvent>;
  update(
    id: string,
    params: UpdateCustomCalendarEventParams,
    options?: CallOptions,
  ): Promise<CustomCalendarEvent>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface CalendarFilters {
  campaigns?: readonly string[] | undefined;
  campaignTags?: readonly string[] | undefined;
  credentials?: readonly string[] | undefined;
  messages?: readonly string[] | undefined;
  messageTags?: readonly string[] | undefined;
  networks?: readonly string[] | undefined;
  postSources?: readonly string[] | undefined;
  statuses?: readonly string[] | undefined;
  teams?: readonly string[] | undefined;
  users?: readonly string[] | undefined;
  hasFirstComment?: Flag | undefined;
  promotion?: ReadonlyArray<'promoted' | 'organic' | 'unknown'> | undefined;
  showArchived?: Flag | undefined;
}
interface CalendarFirstComment {
  Id: string;
  Enabled: number;
  Network: string;
  Status: string;
  ScheduledAt: string;
  Text: string | null;
  CampaignId: string | null;
  LinkTitle: string | null;
  LinkUrl: string | null;
  ImageUrl: string | null;
  MediaIds: string[];
}
interface CalendarMedia {
  Id: string;
  Status: string;
  Resource: string;
  Name: string;
  VideoPreview: string | null;
  Description: string;
  Type: string;
  StorageId: string | null;
  Thumbnail?: string;
}
interface CalendarMessage {
  AltTexts: string[];
  CampaignId: string;
  Clicks: number;
  Converts: number;
  CreatedBy: string;
  Description: string;
  Id: string;
  ImageUrl: string;
  IsBoardMessage: number;
  LinkTitle: string;
  LinkUrl: string;
  MediaIds: string[];
  Message: string;
  MessageLength: number;
  Network: string;
  Status: string;
  Subject: string;
  Type: string;
  Url: string;
  VideoPreview: string | null;
  PollData?: Record<string, unknown>;
}
interface CalendarParams {
  fromDate: string;
  toDate: string;
  filters?: CalendarFilters | undefined;
}
interface CalendarPost {
  CampaignId: string;
  Clicks: number;
  ContentSource: string;
  Converts: number;
  CredentialIds: string[];
  Id: string;
  MessageId: string;
  Network: string;
  ShareAsInstagramStory: 0 | 1 | null;
  Source: string;
  StartDateTime: string;
  StartDateTimeUTC: string;
  Status: string;
  ApproveStatus: string;
  TotalCount: number;
  MessageIds: string[];
  FirstCommentId: string | null;
  WorkflowId?: string;
}
interface CalendarPostlog {
  Id: string;
  CredentialId: string;
  PostId: string;
  MessageId: string;
  Status: string;
  RemoteUrl: string;
  PublishedDate: string | null;
  PollData?: Record<string, unknown>;
}
declare class CalendarResource extends BaseResource {
  readonly customEvents: CalendarCustomEventsResource;
  constructor(httpClient: BaseHttpClient);
  get(params: CalendarParams, options?: CallOptions): Promise<CalendarResponse>;
}
interface CalendarResponse {
  Campaigns: Record<string, CalendarCampaign>;
  Credentials: Record<string, CalendarCredential>;
  Media: Record<string, CalendarMedia>;
  Messages: Record<string, CalendarMessage>;
  Posts: Record<string, CalendarPost>;
  Postlogs: CalendarPostlog[];
  FirstComments: Record<string, CalendarFirstComment>;
  CommentLogs: CalendarCommentLog[];
  CustomEvents: CustomCalendarEvent[];
}
interface CallOptions {
  signal?: AbortSignal | undefined;
  timeout?: number | undefined;
}
interface Campaign {
  Id: string;
  Created: string;
  Modified: string;
  Name: string;
  Status: CampaignStatus | 'deleted';
  AccountId: string;
  CreatedBy: string;
  ModifiedBy: string;
  Url: string;
  Color: string;
  ShortUrl: string;
  StartDate: string;
  EndDate: string;
  LastConversionDate: string;
  LastCommentFound: string | null;
  SendSummary: string;
  Clicks: number;
  ChildClicks: number;
  BoardClicks: number;
  Converts: number;
  ChildConverts: number;
  BoardConverts: number;
  Comments: number;
  NewComments: number;
  Likes: number;
  TotalMessages: number;
  TotalPosts: number;
  TotalPendingPosts: number;
  TotalDraftPosts: number;
  SFDCCampaignId: string;
  SFDCCampaignName: string;
  SFDCCampaignOption: string;
  Utm: string;
  IsAutoGenerated: 0 | 1;
  Teams?: Array<{
    Id: string;
    Name: string;
  }>;
  Tags?: string[];
}
interface CampaignGetParams {
  withTags?: Flag | undefined;
}
interface CampaignListItem {
  Id: string;
  Name: string;
  Color: string;
  TotalPosts: number;
  TotalPendingPosts: number;
  TotalDraftPosts: number;
  Clicks: number;
  Converts: number;
  Created: string;
  EndDate: string;
  Status: CampaignStatus | 'deleted';
  Comments: number;
  IsAutoGenerated: 0 | 1;
  PostsSent: number;
  PendingAppPosts?: number;
  PendingBoardPosts?: number;
  Tags?: string[];
}
interface CampaignListParams extends Omit<PaginationParams, '_count' | '_order'> {
  _count?: number | undefined;
  _order?: CampaignOrder | undefined;
  q?: string | undefined;
  status?:
    | CampaignStatus
    | `${CampaignStatus},${CampaignStatus}`
    | `${CampaignStatus},${CampaignStatus},${CampaignStatus}`
    | `${CampaignStatus},${CampaignStatus},${CampaignStatus},${CampaignStatus}`
    | undefined;
  withTags?: Flag | undefined;
}
type CampaignOrder = SortOrder<
  'created' | 'clicks' | 'converts' | 'comments' | 'name' | 'status' | 'q'
>;
type CampaignStatus = 'active' | 'paused' | 'archived' | 'complete';
declare class CampaignsResource extends BaseResource {
  get(id: string, params?: CampaignGetParams, options?: CallOptions): Promise<Campaign>;
  list(params?: CampaignListParams, options?: CallOptions): Promise<Page<CampaignListItem>>;
  listAll(
    params?: Omit<CampaignListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<CampaignListItem, void, undefined>;
  create(params: CreateCampaignParams, options?: CallOptions): Promise<CreatedCampaign>;
  update(id: string, params: UpdateCampaignParams, options?: CallOptions): Promise<Campaign>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface CannedResponse {
  ID: string;
  AccountID: string;
  Name: string;
  Content: string;
  Visibility: CannedResponseVisibility;
  Created: string;
  Modified: string;
  EditDate: string;
  Deleted: string;
  CreatedBy: CannedResponseAuthor;
  ModifiedBy: CannedResponseAuthor | null;
}
interface CannedResponseAuthor {
  Id: string;
  Name: string;
  Email: string;
}
interface CannedResponseListParams extends Omit<PaginationParams, '_count' | '_order'> {
  _count?: number | undefined;
  _order?:
    | `${'created' | 'updated' | 'createdBy' | 'name' | 'privacy'}${'' | ',0' | ',1'}`
    | undefined;
  q?: string | undefined;
}
type CannedResponseVisibility = 'shared' | 'private';
declare class CannedResponsesResource extends BaseResource {
  list(params?: CannedResponseListParams, options?: CallOptions): Promise<Page<CannedResponse>>;
  listAll(
    params?: Omit<CannedResponseListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<CannedResponse, void, undefined>;
  get(id: string, options?: CallOptions): Promise<CannedResponse>;
  create(params: CreateCannedResponseParams, options?: CallOptions): Promise<CannedResponse>;
}
interface ChangePostCampaignParams {
  campaignId: string;
}
interface Click {
  Id: string;
  Created: string;
  CampaignId: string;
  MessageId: string;
  PostId: string;
  PostlogId: string;
  LeadId: string;
  ConversionTagId: string | null;
  CredentialId: string;
  CampaignName: string;
  CredentialName: string;
  Message: string;
  LinkUrl: string;
  LinkTitle: string;
  ImageUrl: string;
  Picture: number;
  RemoteUrl: string;
  ConvertedDate: string;
  Network: string;
  UserAgent: string;
  GeoCountry: string;
  GeoCity: string;
  GeoOrganization: string;
  GeoLongitude: number;
  GeoLatitude: number;
}
interface ClickListParams {
  _page?: number | undefined;
  _count?: 10 | 25 | 50 | 100 | 200 | undefined;
  _order?: ClickOrder | undefined;
  convertsOnly?: Flag | undefined;
  messageId?: string | undefined;
  leadId?: string | undefined;
  campaignId?: string | undefined;
  visitorId?: string | undefined;
  before?: string | undefined;
  after?: string | undefined;
}
type ClickOrder = SortOrder<'created' | 'campaignName' | 'credentialName' | 'convertedDate'>;
declare class ClicksResource extends BaseResource {
  list(params?: ClickListParams, options?: CallOptions): Promise<Page<Click>>;
  listAll(
    params?: Omit<ClickListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Click, void, undefined>;
}
interface Cname {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  Name: string;
  IsSecure?: boolean;
  NextGenerateDate?: string;
  CertificateState?: 'pending' | 'valid' | 'error';
  CertificateId?: string | null;
}
interface CnameListParams {
  _page?: number | undefined;
  _count?: number | undefined;
}
declare class CnamesResource extends BaseResource {
  list(params?: CnameListParams, options?: CallOptions): Promise<Page<Cname>>;
  listAll(options?: CallOptions): AsyncGenerator<Cname, void, undefined>;
  create(params: CreateCnameParams, options?: CallOptions): Promise<Cname>;
  update(id: string, params: UpdateCnameParams, options?: CallOptions): Promise<Cname>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface Comment {
  ProfileName: string;
  Date: string;
  CommentText: string;
  CommentId: string;
  ActivityId: string;
  Network: string;
  PostlogId: string;
}
type CommentListParams = {
  network?: string | undefined;
} & (
  | {
      beforeDate: string;
      beforeActivityId: string;
    }
  | {
      beforeDate?: undefined;
      beforeActivityId?: undefined;
    }
);
interface CommentsByPostlogParams {
  beforeDate: string;
  beforeCommentId: string;
}
declare class CommentsResource extends BaseResource {
  list(params?: CommentListParams, options?: CallOptions): Promise<Comment[]>;
  listByPostlog(
    postlogId: string,
    params?: CommentsByPostlogParams,
    options?: CallOptions,
  ): Promise<Comment[]>;
}
interface Conversation {
  Id: string;
  Created: string;
  Modified: string;
  EventDate: string;
  InboxId: string;
  Status: ConversationStatus | 'deleted' | 'placeholder';
  Network: string;
  Source: 'sdb' | 'streams';
  SourceId: string;
  ItemType: ConversationItemType;
  CredentialId: string | null;
  AnswerableCredentialId: string | null;
  AssigneeId: string | null;
  OrderValue: string;
  IsManuallyCreated: boolean;
  IsAdvocateInvolved: boolean;
  Assignment: {
    Id: string;
    Created: string;
    Modified: string;
    ItemId: string;
    AssigneeId: string;
    IsSeen: boolean;
  } | null;
  Data: Record<string, unknown> | null;
  LastNote: ConversationNote | null;
  IsSeen: boolean;
  Tags: ConversationTagRef[];
  Permalink: string | null;
  ItemAuthor: string | null;
  Language: string | null;
}
interface ConversationAssignment {
  Ids: string[];
  AssigneeId: string;
}
type ConversationItemType = 'Conversation' | 'Post' | 'Mention' | 'Reply';
interface ConversationListParams {
  type?: string | undefined;
  status?: string | undefined;
  network?: string | undefined;
  language?: string | undefined;
  assignee_id?: string | undefined;
  tag?: string | undefined;
  q?: string | undefined;
  _count?: number | undefined;
}
interface ConversationNote {
  Id: string;
  Created: string;
  CreatedBy: string;
  IsVisible: boolean;
  ItemId: string;
  ObjectType: 'Note';
  Data: {
    Id: string;
    Created: string;
    Modified: string;
    AuditTrailId: string;
    Message: string;
    AdditionalData: {
      Mentions: Array<{
        id: string;
        indices: {
          start: number;
          length: number;
        } | null;
      }>;
    };
    IsDeleted: boolean;
  };
}
type ConversationStatus = 'open' | 'closed';
interface ConversationTag {
  Id: string;
  Created: string;
  Modified: string;
  InboxId?: string;
  Value: string;
}
interface ConversationTagListParams {
  q?: string | undefined;
  _page?: number | undefined;
  _count?: ConversationTagPageSize | undefined;
  _order?: ConversationTagOrder | undefined;
}
type ConversationTagOrder = SortOrder<'created' | 'tag'>;
type ConversationTagPageSize =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20;
interface ConversationTagRef {
  Id: string;
  Created: string;
  Modified: string;
  InboxId: string;
  Value: string;
}
declare class ConversationTagsResource extends BaseResource {
  list(params?: ConversationTagListParams, options?: CallOptions): Promise<Page<ConversationTag>>;
  listAll(
    params?: Omit<ConversationTagListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<ConversationTag, void, undefined>;
  get(id: string, options?: CallOptions): Promise<ConversationTag>;
  update(id: string, params: UpdateConversationTagParams, options?: CallOptions): Promise<void>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface ConversationTimeline {
  Content: ConversationTimelineContent;
  AuditTrail: ConversationTimelineEvent[];
}
type ConversationTimelineContent =
  | {
      TotalCount: number;
      Replies: Record<string, unknown>[];
      Profiles: Record<string, unknown>[];
    }
  | {
      Messages: Record<string, unknown>[];
    }
  | {
      Conversation: Record<string, unknown> | null;
    };
interface ConversationTimelineEvent {
  Id: string;
  Created: string;
  CreatedBy: string;
  IsVisible: boolean;
  ItemId: string;
  ObjectType: 'Note' | 'Share' | 'Like' | 'LinkedInTopics';
  Data: Record<string, unknown> | null;
}
interface ConversationTimelineParams {
  last_loaded_id?: string | undefined;
}
declare class ConversationsResource extends BaseResource {
  list(params?: ConversationListParams, options?: CallOptions): Promise<Page<Conversation>>;
  get(id: string, options?: CallOptions): Promise<Conversation>;
  updateStatus(id: string, status: ConversationStatus, options?: CallOptions): Promise<void>;
  getTimeline(
    id: string,
    params?: ConversationTimelineParams,
    options?: CallOptions,
  ): Promise<ConversationTimeline>;
  assign(
    id: string,
    params: AssignConversationParams,
    options?: CallOptions,
  ): Promise<ConversationAssignment>;
  addNote(id: string, note: string, options?: CallOptions): Promise<ConversationNote>;
  updateTags(
    id: string,
    tags: readonly string[],
    options?: CallOptions,
  ): Promise<ConversationTagRef[]>;
  reply(id: string, params: ReplyConversationParams, options?: CallOptions): Promise<void>;
  createSalesforceCase(
    id: string,
    params: CreateSalesforceCaseParams,
    options?: CallOptions,
  ): Promise<void>;
}
interface ConversionTag {
  Id: string;
  Tag: string;
  Value: string;
  Status: 'active' | 'inactive';
  Conversions: number;
}
interface ConversionTagListParams {
  _page?: number | undefined;
  _count?: 20 | 25 | 50 | 100 | undefined;
  _order?: ConversionTagOrder | undefined;
}
type ConversionTagOrder = SortOrder<'tag' | 'value' | 'status'>;
declare class ConversionTagsResource extends BaseResource {
  list(params?: ConversionTagListParams, options?: CallOptions): Promise<Page<ConversionTag>>;
  listAll(
    params?: Omit<ConversionTagListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<ConversionTag, void, undefined>;
}
interface CreateBoardMessageParams {
  boardId: string;
  messageId: string;
  startDate?: string | undefined;
  expireDate?: string | undefined;
  important?: Flag | undefined;
  topicIds?: string | undefined;
}
interface CreateCampaignParams {
  name: string;
  url?: string | undefined;
  tagIds?: string | undefined;
}
interface CreateCannedResponseParams {
  name: string;
  content: string;
  visibility?: CannedResponseVisibility | undefined;
}
interface CreateCnameParams {
  cname: string;
}
interface CreateCustomCalendarEventParams {
  title: string;
  description?: string | undefined;
  startDate: number;
  endDate?: number | undefined;
  campaignIds?: readonly string[] | undefined;
}
interface CreateFolderParams {
  name: string;
  folderId?: string | undefined;
}
interface CreateIntegrationParams {
  type: 'cd' | 'ga' | 'facebook' | 'linkedinAds';
  cnameId: string;
  settings?: IntegrationSettings | undefined;
}
interface CreateMediaParams {
  resource: string;
  folderId?: string | undefined;
}
interface CreateMessageParams {
  network: Network;
  campaignId: string;
  message: string;
  linkUrl?: string | undefined;
  linkTitle?: string | undefined;
  description?: string | undefined;
  imageUrl?: string | undefined;
  tagIds?: string | undefined;
  tags?: readonly string[] | undefined;
  media?: string | undefined;
  title?: string | undefined;
}
interface CreateNormalStoryParams {
  boardId?: string | undefined;
  title: string;
  description: string;
  campaignId: string;
  mediaIds?: string | undefined;
  link?: string | undefined;
  messageIds?: string | undefined;
  topicIds?: string | undefined;
  tagIds?: string | undefined;
  tags?: readonly string[] | undefined;
  publishDatetime?: number | undefined;
  expirationDatetime?: number | undefined;
  isDraft?: Flag | undefined;
  isFeatured?: Flag | undefined;
  workflowId?: string | undefined;
  postlogId?: undefined;
}
interface CreatePostParams {
  messageId: string;
  credentialIds: string;
  startDateTime?: number | undefined;
  status?: 'pending' | 'inqueue' | 'draft' | 'inqueue-draft' | undefined;
  targetingPresetId?: string | undefined;
  workflowId?: string | undefined;
  firstComment?: FirstCommentInput | undefined;
}
interface CreateRepostStoryParams {
  postlogId: string;
  boardId?: string | undefined;
  title?: string | undefined;
  description?: string | undefined;
  campaignId?: string | undefined;
  topicIds?: string | undefined;
  tagIds?: string | undefined;
  tags?: readonly string[] | undefined;
  publishDatetime?: number | undefined;
  expirationDatetime?: number | undefined;
  isDraft?: Flag | undefined;
  isFeatured?: Flag | undefined;
  workflowId?: string | undefined;
  generateMessages?: Flag | undefined;
}
interface CreateSalesforceCaseParams {
  integration_id: string;
  case_owner?: string | undefined;
  contact_id?: string | undefined;
  case_description?: string | undefined;
}
type CreateStoryParams = CreateNormalStoryParams | CreateRepostStoryParams;
type CreateStreamParams = {
  streamTabId: string;
  credential: string;
  position?: number | undefined;
} & (
  | {
      type: 'keyword';
      keyword: string;
    }
  | {
      type: 'feed';
      user: string;
    }
  | {
      type: Exclude<StreamType, 'keyword' | 'feed'>;
    }
);
interface CreateStreamTabParams {
  name: string;
}
interface CreateTagParams {
  tag: string;
}
interface CreateTeamEntitiesParams {
  teamIds: string;
}
interface CreateTeamParams {
  name: string;
}
interface CreateTopicParams {
  boardId: string;
  name: string;
}
interface CreateUploadParams {
  source: string;
  name?: string | undefined;
  mimeType?: string | undefined;
}
interface CreateUserParams {
  firstName: string;
  lastName: string;
  email: string;
  password?: string | undefined;
  role: UserRole | `020${string}`;
  timezone?: string | undefined;
  language?: UserLanguage | undefined;
}
interface CreateWebhookConfigParams {
  event: string;
  name: string;
  url: string;
  description?: string | undefined;
  isEnabled?: Flag | undefined;
  isHidden?: Flag | undefined;
}
interface CreateWorkflowItemParams {
  entityId: string;
  workflowId: string;
}
interface CreatedCampaign extends Omit<
  Campaign,
  | 'StartDate'
  | 'Clicks'
  | 'ChildClicks'
  | 'BoardClicks'
  | 'Converts'
  | 'ChildConverts'
  | 'BoardConverts'
  | 'Comments'
  | 'NewComments'
  | 'Likes'
  | 'TotalMessages'
  | 'TotalPosts'
  | 'TotalPendingPosts'
  | 'TotalDraftPosts'
  | 'IsAutoGenerated'
  | 'Teams'
  | 'Tags'
> {
  StartDate: number;
  Clicks: '';
  ChildClicks: '';
  BoardClicks: '';
  Converts: '';
  ChildConverts: '';
  BoardConverts: '';
  Comments: '';
  NewComments: '';
  Likes: '';
  TotalMessages: '';
  TotalPosts: '';
  TotalPendingPosts: '';
  TotalDraftPosts: '';
  IsAutoGenerated: false;
}
interface CustomCalendarEvent {
  ID: string;
  Title: string;
  Description: string;
  Color: string;
  StartDateTime: string;
  EndDateTime: string;
  Campaigns: CustomCalendarEventCampaign[];
}
interface CustomCalendarEventCampaign {
  Id: string;
  Name: string;
  Url: string;
  Color: string;
  Status: string;
}
interface CustomCalendarEventListParams extends Omit<PaginationParams, '_order'> {
  _order?: 'created' | 'modified' | 'startDateTime' | undefined;
  ids?: readonly string[] | undefined;
  campaignIds?: readonly string[] | undefined;
  after?: number | undefined;
  before?: number | undefined;
}
interface Dashboard {
  Id: string;
  Created: string;
  Modified: string;
  CreatedBy: string;
  ModifiedBy: string;
  Name: string;
  Description: string;
  Visibility: DashboardVisibility;
  DatePeriod: DashboardDatePeriod;
  Filters: Record<string, Record<string, unknown>>;
  IsFavorite: boolean;
  Widgets: DashboardWidget[];
}
interface DashboardDatePeriod {
  Type: string | null;
  From: string | null;
  To: string | null;
}
interface DashboardListItem {
  Id: string;
  Name: string | null;
  Description: string | null;
  Visibility: DashboardVisibility;
  CreatedBy: string | null;
  Created: string;
  UserId: string | null;
  IsFavorite: boolean;
  CreatorName: string | null;
  LinkSharingVisibility?: 'none' | 'anyone' | 'anyone_with_password';
}
interface DashboardListParams extends Omit<PaginationParams, '_count' | '_order'> {
  _count?: number | undefined;
  _order?:
    | `${'name' | 'description' | 'visibility' | 'createdBy' | 'creatorName' | 'createdOn' | 'linkSharingVisibility'}${'' | ',0' | ',1'}`
    | undefined;
  search?: string | undefined;
  visibility?: DashboardVisibility | undefined;
}
interface DashboardListResponse extends Page<DashboardListItem> {
  TotalUnfiltered: number;
}
interface DashboardReportData {
  Data: Array<Record<string, unknown>> | Record<string, unknown>;
  Entities?: Record<string, unknown>;
  Extended?: DashboardReportData;
}
interface DashboardReportParams {
  id: string;
  filter?: object | undefined;
}
interface DashboardReportWidget {
  Id: string;
  Created: string;
  Modified: string;
  CreatedBy: string;
  ModifiedBy: string;
  Name: string;
  Description: string;
  Metadata: string;
  Type: 'report';
  ChartType: string;
  Source: string;
  SubjectType: string;
  Groups: string[];
  Metrics: string[];
  OrderBy: Array<{
    Field: string;
    Direction: 'ascending' | 'descending';
  }>;
  Filter: Record<string, unknown>;
  Limit: number | null;
  DatePeriod: DashboardDatePeriod;
}
interface DashboardTextWidget {
  Id: string;
  Created: string;
  Modified: string;
  CreatedBy: string;
  ModifiedBy: string;
  Name: string;
  Description: string;
  Metadata: string;
  Type: 'text';
  Content: string;
}
type DashboardVisibility = 'shared' | 'private';
type DashboardWidget = DashboardReportWidget | DashboardTextWidget;
declare class DashboardsResource extends BaseResource {
  list(params?: DashboardListParams, options?: CallOptions): Promise<DashboardListResponse>;
  listAll(
    params?: Omit<DashboardListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<DashboardListItem, void, undefined>;
  get(id: string, options?: CallOptions): Promise<Dashboard>;
  getReportData(
    dashboardId: string,
    params: DashboardReportParams,
    options?: CallOptions,
  ): Promise<DashboardReportData>;
}
interface DeleteBoardMessageParams {
  boardId: string;
  messageId: string;
}
interface DeleteTeamEntitiesParams {
  teamIds: string;
}
declare class EventsNamespace {
  readonly webhooks: WebhookConfigsResource;
  readonly webhookLog: WebhookLogResource;
  readonly webhookEvents: WebhookEventsResource;
  constructor(httpClient: BaseHttpClient);
}
interface ExportDestination {
  Email?: string | string[];
  Description?: string;
  FirstName?: string;
  LastName?: string;
  AccountName?: string;
  Container?: string;
  Host?: string;
  Port?: number;
  Timeout?: number;
  Directory?: string;
  Username?: string;
  Password?: string;
  Key?: string;
  Secret?: string;
  BucketName?: string;
  Path?: string;
  Region?: string;
  IncomingWebhookURL?: string;
}
interface ExportDetail extends Omit<ExportItem, 'Status'> {
  Status: 'active' | 'inactive' | 'hidden';
  LastRunDate?: string;
  LastRunFile?: string;
}
interface ExportItem {
  Id: string;
  DestinationType: string;
  Destination: ExportDestination;
  Type: string;
  Frequency: string;
  TimeRange: string;
  Status: 'active' | 'inactive';
}
interface ExportListParams {
  _page?: number | undefined;
  _order?: ExportOrder | undefined;
  status?: 'active' | 'inactive' | undefined;
}
type ExportOrder = SortOrder<'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'>;
declare class ExportsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<ExportDetail>;
  list(params?: ExportListParams, options?: CallOptions): Promise<Page<ExportItem>>;
}
interface FirstComment {
  Id: string;
  Network: string;
  Status: string;
  ScheduledAt: string;
  Text: string | null;
  CampaignId: string | null;
  LinkTitle: string | null;
  LinkUrl: string | null;
  ImageUrl: string | null;
  Media: unknown[];
}
interface FirstCommentInput {
  text?: string | undefined;
  media?: string | undefined;
}
type Flag = boolean | 0 | 1;
interface Folder {
  Id: string;
  Name: string;
  FolderId: string | null;
  Created: string;
  FilesCount?: number;
  AccountId?: string;
  Status?: string;
  Modified?: string;
  ModifiedBy?: string;
}
interface FolderListParams {
  folderId?: string | undefined;
  q?: string | undefined;
  _page?: number | undefined;
  _count?: number | undefined;
  orderBy?: 'created' | 'name' | undefined;
  orderDir?: 'asc' | 'desc' | undefined;
}
declare class FoldersResource extends BaseResource {
  list(params?: FolderListParams, options?: CallOptions): Promise<Page<Folder>>;
  listAll(
    params?: Omit<FolderListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Folder, void, undefined>;
  get(id: string, options?: CallOptions): Promise<Folder>;
  create(params: CreateFolderParams, options?: CallOptions): Promise<Folder>;
  rename(id: string, name: string, options?: CallOptions): Promise<Folder>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface FollowerDataPoint {
  Followers: number;
  FollowersAdded: number;
  HistoryDate: string;
}
interface FollowersParams {
  fromDate?: string | undefined;
  toDate?: string | undefined;
}
declare class FollowersResource extends BaseResource {
  get(
    credentialId: string,
    params?: FollowersParams,
    options?: CallOptions,
  ): Promise<FollowerDataPoint[]>;
}
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';
declare class InboxNamespace {
  readonly comments: CommentsResource;
  readonly conversations: ConversationsResource;
  readonly conversationTags: ConversationTagsResource;
  readonly cannedResponses: CannedResponsesResource;
  constructor(httpClient: BaseHttpClient);
}
interface Integration extends Omit<IntegrationListItem, 'Status' | 'Type'> {
  Type: IntegrationType;
  Status: IntegrationStatus;
  RemoteId: string | null;
  FilterCondition: string | null;
  Alias: string | null;
  Assets?: IntegrationAssets;
}
type IntegrationActionResult = Record<string, unknown> | unknown[];
interface IntegrationAssets {
  Credentials: Array<{
    Id: string;
    Name: string;
    DisplayName: string;
    Status: string;
    Network: string;
  }>;
  Boards: Array<{
    Id: string;
    Name: string;
  }>;
}
interface IntegrationGetParams {
  withAssets?: Flag | undefined;
}
interface IntegrationListItem {
  Id: string;
  Created: string;
  Modified: string;
  Status: Exclude<IntegrationStatus, 'deleted'>;
  State: IntegrationState;
  AccountId: string;
  Type: IntegrationType | 'slack';
  Version: number;
  CnameId: string | null;
  SettingsData: Record<string, unknown>;
  AuthData?: Record<string, unknown>;
}
interface IntegrationListParams {
  type?: IntegrationListItem['Type'] | undefined;
  _page?: number | undefined;
  _count?: 25 | 50 | 100 | undefined;
  _order?: 'created' | 'created,0' | 'created,1' | undefined;
}
type IntegrationSettings = object;
type IntegrationState = 'enabled' | 'disabled';
type IntegrationStatus = 'valid' | 'invalid' | 'not-verified' | 'deleted';
type IntegrationType =
  | 'cd'
  | 'pardot'
  | 'hubspot'
  | 'ga'
  | 'facebook'
  | 'linkedinAds'
  | 'salesforce'
  | 'marketo'
  | 'proofpoint';
declare class IntegrationsResource extends BaseResource {
  list(params?: IntegrationListParams, options?: CallOptions): Promise<Page<IntegrationListItem>>;
  listAll(
    params?: Omit<IntegrationListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<IntegrationListItem, void, undefined>;
  get(id: string, params?: IntegrationGetParams, options?: CallOptions): Promise<Integration>;
  create(params: CreateIntegrationParams, options?: CallOptions): Promise<Integration>;
  update(id: string, params: UpdateIntegrationParams, options?: CallOptions): Promise<Integration>;
  delete(id: string, options?: CallOptions): Promise<void>;
  executeAction(
    id: string,
    actionName: string,
    payload?: object,
    options?: CallOptions,
  ): Promise<IntegrationActionResult>;
}
interface InviteAdvocateBase {
  boardId: string;
  role?: string | undefined;
  message?: string | undefined;
}
type InviteAdvocateParams = NewInviteAdvocateParams | ReInviteAdvocateParams;
interface InviteAdvocatesResponse {
  Users: InvitedAdvocateUser[];
}
interface InvitedAdvocateUser {
  Id: string;
  Name: string;
  Email: string;
}
interface Lead {
  Id: string;
  ParentId: string | null;
  AccountId: string;
  Type: string;
  Email: string;
  Name: string | null;
  FirstName: string | null;
  LastName: string | null;
  Photo: string | null;
  Phone: string | null;
  IsTracked: boolean;
  IsOptOut: boolean;
  Company: string | null;
  Location: string | null;
  Website: string | null;
  Status: string;
  Profiles: LeadProfile[];
  RemoteLeads?: LeadRemoteLink[];
}
declare class LeadActivitiesResource extends BaseResource {
  list(params?: LeadActivityListParams, options?: CallOptions): Promise<LeadActivityListResponse>;
  listAll(
    params?: Omit<LeadActivityListParams, '_count' | 'next'>,
    options?: CallOptions,
  ): AsyncGenerator<LeadActivity, void, undefined>;
  delete(id: string, leadId: string, options?: CallOptions): Promise<void>;
}
interface LeadActivity {
  Id: string;
  ActivityDate: string;
  AccountId: string;
  ContactId: string;
  Type: string;
  Network: string;
  ProfileId: string | null;
  PostlogId: string | null;
  Data: Record<string, unknown>;
}
interface LeadActivityListParams {
  leadId?: string | undefined;
  _count?: number | undefined;
  next?: string | undefined;
}
interface LeadActivityListResponse {
  Items: LeadActivity[];
  Next?: string;
}
declare class LeadLinksResource extends BaseResource {
  replace(params: ReplaceLeadLinkParams, options?: CallOptions): Promise<void>;
}
interface LeadListParams {
  search?: string | undefined;
  _page?: number | undefined;
  _count?: number | undefined;
  all_leads?: Flag | undefined;
}
interface LeadProfile {
  Network: string;
  Url: string | null;
}
interface LeadRemoteLink {
  IntegrationID: string;
  RemoteIdentifier: string | null;
  LinkedLeadId: string;
  IntegrationType: string;
}
declare class LeadsNamespace {
  readonly leads: LeadsResource;
  readonly activities: LeadActivitiesResource;
  readonly links: LeadLinksResource;
  constructor(httpClient: BaseHttpClient);
}
declare class LeadsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Lead>;
  list(params?: LeadListParams, options?: CallOptions): Promise<Page<Lead>>;
  listAll(
    params?: Omit<LeadListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Lead, void, undefined>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface Link {
  Created: string;
  Hash: string;
  LongUrl: string;
  FinalUrl: string;
  Params: Record<string, string>;
  ShortUrl: string;
}
interface LinkListItem extends LinkRecord {
  CredentialId: string | null;
}
interface LinkListParams extends Omit<PaginationParams, '_order'> {
  _order?: 'created' | 'created,0' | 'created,1' | undefined;
  hash?: string | undefined;
  credentialIds?: string | undefined;
  ids?: string | undefined;
}
interface LinkRecord {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  CampaignId: string;
  MessageId: string | null;
  PostId: string;
  PostlogId: string | null;
  CommentId: string;
  CommentLogId: string;
  Hash: string;
  LongUrl: string;
  ShortUrl: string;
  Clicks: number;
  Converts: number;
}
declare class LinksResource extends BaseResource {
  getByHash(hash: string, options?: CallOptions): Promise<Link>;
  list(params?: LinkListParams, options?: CallOptions): Promise<Page<LinkListItem>>;
  listAll(
    params?: Omit<LinkListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<LinkListItem, void, undefined>;
  update(id: string, params: UpdateLinkParams, options?: CallOptions): Promise<LinkRecord>;
}
interface MeResponse {
  User: {
    Id: string;
    Name: string;
    Email: string;
    LastLogin: string;
  };
  Account: {
    Id: string;
    Name: string;
  };
}
interface MediaItem {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  Status: string;
  FolderId: string | null;
  CreatedBy: string;
  ModifiedBy: string;
  Type: MediaType;
  Size: number;
  Resource: string;
  Name: string;
  Description: string;
  MimeType: string;
  VideoId: number | null;
  VideoPreview: string | null;
  PreviewFrame: number | null;
  VideoSubtitle: string | null;
  IsVisible: 0 | 1 | boolean;
  StorageId: string | null;
  Width: number | null;
  Height: number | null;
  Duration: number | null;
  Title: string | null;
  AltText: string | null;
  Source: string | null;
  FileChecksum: string;
}
type MediaListItem = MediaItem;
interface MediaListParams extends Omit<PaginationParams, '_count' | '_order'> {
  _count?: 10 | 12 | 25 | 30 | 50 | 100 | undefined;
  q?: string | undefined;
  type?: MediaType | undefined;
  folderId?: string | undefined;
}
declare class MediaNamespace {
  readonly media: MediaResource;
  readonly uploads: UploadsResource;
  readonly folders: FoldersResource;
  constructor(httpClient: BaseHttpClient);
}
declare class MediaResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<MediaItem>;
  list(params?: MediaListParams, options?: CallOptions): Promise<Page<MediaListItem>>;
  listAll(
    params?: Omit<MediaListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<MediaListItem, void, undefined>;
  create(params: CreateMediaParams, options?: CallOptions): Promise<MediaItem>;
  update(id: string, params: UpdateMediaParams, options?: CallOptions): Promise<MediaItem>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
type MediaType = 'Image' | 'Video' | 'ImageUrl' | 'PDF' | 'Audio';
interface Message extends MessageListItem {
  IsNative: boolean;
  Media: MessageMedia[];
}
interface MessageGetParams {
  withTags?: Flag | undefined;
}
type MessageListAllParams = MessageListFilter & {
  withTags?: Flag | undefined;
  _order?: MessageOrder | undefined;
};
type MessageListFilter =
  | {
      campaignId: string;
      ids?: string | undefined;
    }
  | {
      campaignId?: string | undefined;
      ids: string;
    };
interface MessageListItem {
  Id: string;
  Created: string;
  Modified: string;
  Status: string;
  AccountId: string;
  CreatedBy: string;
  ModifiedBy: string;
  CampaignId: string;
  Network: SocialNetwork;
  Subject: string;
  Message: string;
  Md5: string;
  ImageUrl: string;
  Description: string;
  LinkTitle: string;
  LinkUrl: string;
  Url: string;
  Clicks: number;
  ChildClicks: number;
  BoardClicks: number;
  Converts: number;
  ChildConverts: number;
  BoardConverts: number;
  ChildrenCount: number;
  Picture: string | number;
  IsBoardMessage: number;
  IsAppMessage: 0 | 1 | boolean;
  Type: string;
  VideoTitle: string | null;
  VideoPreview: string | null;
  PreviewFrame: number | null;
  VideoSubtitle: string | null;
  AltTexts: string[];
  LatestScheduleDate: string | null;
  AverageEngagement: number | null;
  Shares: number | null;
  Language: string | null;
  IsFeatured: 0 | 1 | boolean;
  FeaturedAt: string;
  Tags?: string[];
}
type MessageListParams = MessageListFilter &
  Omit<PaginationParams, '_order'> & {
    withTags?: Flag | undefined;
    _order?: MessageOrder | undefined;
  };
type MessageMedia = Omit<MediaItem, 'VideoPreview'>;
type MessageOrder = SortOrder<'m.date' | 'm.network'>;
declare class MessagesResource extends BaseResource {
  get(id: string, params?: MessageGetParams, options?: CallOptions): Promise<Message>;
  list(params: MessageListParams, options?: CallOptions): Promise<Page<MessageListItem>>;
  listAll(
    params: MessageListAllParams,
    options?: CallOptions,
  ): AsyncGenerator<MessageListItem, void, undefined>;
  create(params: CreateMessageParams, options?: CallOptions): Promise<Message>;
  update(id: string, params: UpdateMessageParams, options?: CallOptions): Promise<Message>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
type Network = SocialNetwork | 'YouTube';
interface NewBulkInviteAdvocateEntry {
  email: string;
  firstName: string;
  lastName: string;
  role?: string | undefined;
  customFields?: Record<string, string> | undefined;
  userId?: undefined;
}
interface NewInviteAdvocateParams extends InviteAdvocateBase {
  email: string;
  firstName: string;
  lastName: string;
  customFields?: Record<string, string> | undefined;
  userId?: undefined;
}
interface NotificationSettings {
  EmailDaily: boolean;
  EmailWeekly: boolean;
  EmailCampaignComplete: boolean;
  EmailPostFailed: boolean;
  EmailFirstCommentPublishingFailed: boolean;
  EmailNoteMention: boolean;
  EmailSocialListeningWeekly: boolean;
  EmailApprovalStepItemAdded: boolean;
  EmailApprovalItemRejected: boolean;
  EmailApprovalItemApproved: boolean;
  EmailApprovalItemRemoved: boolean;
  EmailApprovalItemDeleted: boolean;
  EmailPostExpired: boolean;
  EmailExpiredPostRemoved: boolean;
  EmailPostExpirationReminder: boolean;
  EmailStepApproversListChanged: boolean;
  EmailOnNewAssignment?: boolean;
  EmailOnAssignmentUpdated?: boolean;
  EmailOnNoteAdded?: boolean;
  EmailOnNoteMention?: boolean;
  EmailOnStatusChange?: boolean;
  SendDailyEmailReport?: boolean;
}
declare class NotificationsResource extends BaseResource {
  get(options?: CallOptions): Promise<NotificationSettings>;
  update(params: UpdateNotificationParams, options?: CallOptions): Promise<NotificationSettings>;
}
export declare class Oktopost {
  #private;
  readonly account: AccountNamespace;
  readonly publishing: PublishingNamespace;
  readonly analytics: AnalyticsNamespace;
  readonly inbox: InboxNamespace;
  readonly media: MediaNamespace;
  readonly advocacy: AdvocacyNamespace;
  readonly approvals: ApprovalsNamespace;
  readonly streams: StreamsNamespace;
  readonly leads: LeadsNamespace;
  readonly events: EventsNamespace;
  constructor(config: OktopostConfig);
  me(options?: CallOptions): Promise<MeResponse>;
  getHttpClient(): BaseHttpClient;
}
declare class OktopostAbortError extends OktopostError {
  constructor(message?: string, statusCode?: number, options?: OktopostErrorOptions);
}
type OktopostApiCodes = Record<string, Record<string, number>>;
declare class OktopostApiError extends OktopostError {
  readonly errors?: OktopostApiErrors;
  readonly codes?: OktopostApiCodes;
  readonly messages: string[];
  constructor(message: string, statusCode: number, options?: OktopostApiErrorOptions);
}
interface OktopostApiErrorOptions extends OktopostErrorOptions {
  errors?: OktopostApiErrors | undefined;
  codes?: OktopostApiCodes | undefined;
  messages?: string[] | undefined;
}
type OktopostApiErrors = Record<string, string | string[] | Record<string, string>> | string[];
declare class OktopostArgumentError extends OktopostError {
  constructor(
    message: string,
    options?: {
      cause?: unknown;
    },
  );
}
declare class OktopostAuthError extends OktopostApiError {
  constructor(message?: string, options?: OktopostApiErrorOptions);
}
interface OktopostConfig {
  accountId: string;
  apiKey: string;
  region?: 'us' | 'eu' | undefined;
  baseUrl?: string | undefined;
  timeout?: number | undefined;
  maxRetries?: number | undefined;
  maxRateLimitWaitMs?: number | undefined;
  retryWritesOnServerError?: boolean | undefined;
  shareThrottle?: boolean | undefined;
  fetch?: typeof globalThis.fetch | undefined;
  onRequest?: ((info: OktopostRequestInfo) => void) | undefined;
  onResponse?: ((info: OktopostResponseInfo) => void) | undefined;
}
declare class OktopostConfigError extends OktopostError {
  constructor(message: string);
}
declare class OktopostConnectionError extends OktopostError {
  readonly code?: string;
  readonly requestNotSent: boolean;
  constructor(
    message: string,
    options?: {
      cause?: unknown;
    },
  );
}
declare class OktopostError extends Error {
  readonly statusCode?: number;
  readonly requestId?: string;
  constructor(message: string, statusCode?: number, options?: OktopostErrorOptions);
}
interface OktopostErrorOptions {
  cause?: unknown;
  requestId?: string | undefined;
}
type OktopostHook = 'onRequest' | 'onResponse';
declare class OktopostHookError extends OktopostError {
  readonly hook: OktopostHook;
  constructor(
    hook: OktopostHook,
    message: string,
    statusCode?: number,
    options?: OktopostErrorOptions,
  );
}
declare class OktopostNotFoundError extends OktopostApiError {
  constructor(message?: string, options?: OktopostApiErrorOptions);
}
declare class OktopostPermissionError extends OktopostApiError {
  constructor(message?: string, options?: OktopostApiErrorOptions);
}
declare class OktopostRateLimitError extends OktopostApiError {
  readonly limit: OktopostRateLimitKind;
  readonly retryAfter?: number;
  constructor(message?: string, options?: OktopostRateLimitErrorOptions);
}
interface OktopostRateLimitErrorOptions extends OktopostApiErrorOptions {
  statusCode?: number | undefined;
  limit?: OktopostRateLimitKind | undefined;
  retryAfter?: number | undefined;
}
type OktopostRateLimitKind = 'plan' | 'burst';
interface OktopostRequestInfo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
  attempt: number;
}
declare class OktopostResponseBodyError extends OktopostError {
  constructor(message: string, statusCode: number, options?: OktopostErrorOptions);
}
interface OktopostResponseInfo {
  status: number;
  headers: Record<string, string>;
  body: unknown;
  durationMs: number;
  attempt: number;
}
declare class OktopostTimeoutError extends OktopostError {
  constructor(message?: string, statusCode?: number, options?: OktopostErrorOptions);
}
interface Page<T> {
  Items: T[];
  Total: number;
}
interface PaginationParams {
  _page?: number | undefined;
  _count?: 25 | 50 | 100 | undefined;
  _order?: string | undefined;
}
interface Post {
  Id: string;
  Created: string;
  Modified: string;
  Status: PostStatus;
  AccountId: string;
  CreatedBy: string;
  ModifiedBy: string;
  Source: PostSource;
  ContentSource: string;
  Queued: number;
  CampaignId: string;
  MessageId: string;
  MessageChildId: string;
  MessageStatus: string;
  Network: string;
  StartDateTime: string;
  Groups: string;
  GroupsCount: number;
  TotalCount: number;
  TargetGeo: string;
  UpdateStatus: number | '1';
  Flag: string;
  Clicks: number;
  Converts: number;
  Comments: number;
  NewComments: number;
  Likes: number;
  Utm: string;
  BoardId: string | null;
  ApproveStatus?: string;
  Credentials: string[];
  Stats?: PostStats;
  Postlogs?: Postlog[];
  FirstComment?: FirstComment;
  Campaign?: CampaignListItem;
  Message?: MessageListItem;
  MessageIds?: string[];
  Playlists?: string[] | null;
  SourceApplication?: string | null;
  StoryId?: string | null;
  ShareToInstagramFeed?: boolean | 0 | 1 | null;
  ShareAsInstagramStory?: boolean | 0 | 1 | null;
}
declare class PostAnalyticsResource extends BaseResource {
  get(postId: string, options?: CallOptions): Promise<PostAnalyticsStats>;
}
interface PostAnalyticsStats {
  LinkClicks: number;
  Conversions: number;
  Comments: number;
  Likes: number;
  Shares: number;
  ImpressionsAdded: number;
}
interface PostGetParams {
  stats?: Flag | undefined;
  postlogs?: Flag | undefined;
}
interface PostListParams extends Omit<PaginationParams, '_count' | '_order'> {
  _count?: number | undefined;
  _order?: PostOrder | undefined;
  campaignId?: string | undefined;
  messageId?: string | undefined;
  status?: PostStatus | undefined;
  createdBy?: string | undefined;
  source?: Exclude<PostSource, 'Embedded' | 'Native'> | undefined;
  before?: string | undefined;
  after?: string | undefined;
  withPostlogs?: Flag | undefined;
  withMessages?: Flag | undefined;
  withCampaigns?: Flag | undefined;
  withTags?: Flag | undefined;
}
declare class PostLogResource extends BaseResource {
  listByPost(postId: string, options?: CallOptions): Promise<Postlog[]>;
  get(id: string, params?: PostlogGetParams, options?: CallOptions): Promise<Postlog>;
}
type PostOrder = SortOrder<'created' | 'modified' | 'startDateTime'>;
type PostSource = 'UI' | 'API' | 'Autoposter' | 'Bookmarklet' | 'Board' | 'Embedded' | 'Native';
type PostStats = PostAnalyticsStats;
type PostStatus =
  | 'pending'
  | 'inqueue'
  | 'inqueue-draft'
  | 'draft'
  | 'complete'
  | 'incomplete'
  | 'error'
  | 'running'
  | 'deleted';
interface Postlog {
  Id: string;
  PostId: string;
  CampaignId: string;
  MessageId: string;
  CredentialId: string;
  LinkId: string;
  LinkIds: string[];
  Created: string;
  Modified: string;
  Status: 'success' | 'error' | 'deleted';
  Network: string;
  RemoteId: string;
  RemoteUrl: string;
  Error: string;
  Stats?: PostlogStats;
}
interface PostlogGetParams {
  stats?: Flag | undefined;
}
interface PostlogStats {
  ImpressionsAdded: number;
  PlaysAdded: number;
  Reach: number;
  Engagement: number;
  Conversions: number;
  LinkClicks?: number;
  Replies?: number;
  EngagementsCommon: {
    LikesAdded: number;
    SharesAdded: number;
    CommentsAdded: number;
  };
  EngagementsNetworkSpecific: Partial<Record<string, number>>;
  VideoViews?: number;
  VideoViewers?: number;
  VideoAverageWatchtime?: number;
  FollowersGainedFromPostAdded?: number;
  ProfileViewsFromPostAdded?: number;
  PremiumLinkClicksFromPostAdded?: number;
  PollVotesAdded?: number;
  PollOptionVotes?: Array<Record<string, unknown>>;
}
declare class PostsResource extends BaseResource {
  get(id: string, params?: PostGetParams, options?: CallOptions): Promise<Post>;
  list(params?: PostListParams, options?: CallOptions): Promise<Page<Post>>;
  listAll(
    params?: Omit<PostListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Post, void, undefined>;
  create(params: CreatePostParams, options?: CallOptions): Promise<Post>;
  update(id: string, params: UpdatePostParams, options?: CallOptions): Promise<Post>;
  changeCampaign(
    id: string,
    params: ChangePostCampaignParams,
    options?: CallOptions,
  ): Promise<Post>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
declare class PublishingNamespace {
  readonly campaigns: CampaignsResource;
  readonly messages: MessagesResource;
  readonly posts: PostsResource;
  readonly postLog: PostLogResource;
  readonly calendar: CalendarResource;
  readonly tags: TagsResource;
  readonly links: LinksResource;
  constructor(httpClient: BaseHttpClient);
}
interface ReBulkInviteAdvocateEntry {
  userId: string;
  email?: undefined;
  firstName?: undefined;
  lastName?: undefined;
  role?: undefined;
  customFields?: undefined;
}
interface ReInviteAdvocateParams extends InviteAdvocateBase {
  userId: string;
  email?: undefined;
  firstName?: undefined;
  lastName?: undefined;
  customFields?: undefined;
}
interface ReplaceLeadLinkParams {
  integrationId: string;
  linkedRecordId: string;
  newLinkedRecordId: string;
}
interface ReplyConversationParams {
  message: string;
  credential_id?: string | undefined;
  parent_comment_id?: string | undefined;
  media?: readonly unknown[] | undefined;
}
interface RequestOptions extends CallOptions {
  query?: object | undefined;
  body?: object | undefined;
}
export declare const SDK_VERSION: string;
type SocialNetwork =
  | 'Twitter'
  | 'LinkedIn'
  | 'Facebook'
  | 'Instagram'
  | 'Youtube'
  | 'WeChat'
  | 'Xing'
  | 'TikTok'
  | 'Threads'
  | 'Bluesky'
  | 'WhatsApp';
interface SocialProfile {
  Id: string;
  Created: string;
  Name: string;
  DisplayName: string;
  Status: 'valid' | 'invalid' | 'deleted';
  Network: SocialNetwork;
  ImageLink: string;
  NetworkUsername: string;
  NativePostsEnabled: number;
  NetworkAccountId?: string;
  Teams?: Array<{
    Id: string;
    Name: string;
  }>;
  IsAdvocateAttached?: boolean;
}
interface SocialProfileListParams {
  network?: string | undefined;
  includeInvalid?: Flag | undefined;
  includeIsAdvocateAttached?: Flag | undefined;
  _page?: number | undefined;
  _count?: 25 | 50 | 100 | undefined;
  _order?: 'created' | 'created,0' | 'created,1' | undefined;
}
declare class SocialProfilesResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<SocialProfile>;
  list(params?: SocialProfileListParams, options?: CallOptions): Promise<Page<SocialProfile>>;
  listAll(
    params?: Omit<SocialProfileListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<SocialProfile, void, undefined>;
  update(
    id: string,
    params: UpdateSocialProfileParams,
    options?: CallOptions,
  ): Promise<SocialProfile>;
  delete(id: string, options?: CallOptions): Promise<SocialProfile>;
  listTargetingPresets(
    id: string,
    params?: TargetingPresetListParams,
    options?: CallOptions,
  ): Promise<Page<TargetingPreset>>;
  listAllTargetingPresets(
    id: string,
    options?: CallOptions,
  ): AsyncGenerator<TargetingPreset, void, undefined>;
}
type SortOrder<Key extends string> =
  | `${Key}${'' | ',0' | ',1'}`
  | `${Key}${'' | ',0' | ',1'}|${Key}${'' | ',0' | ',1'}`
  | `${Key}${'' | ',0' | ',1'}|${Key}${'' | ',0' | ',1'}|${Key}${'' | ',0' | ',1'}`;
declare class StoriesResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Story>;
  list(
    params?: StoryListParams,
    options?: CallOptions,
  ): Promise<
    Page<StoryListItem> & {
      Count: number;
      Offset: number;
    }
  >;
  listAll(
    params?: Omit<StoryListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<StoryListItem, void, undefined>;
  create(params: CreateStoryParams, options?: CallOptions): Promise<Story>;
  update(id: string, params: UpdateStoryParams, options?: CallOptions): Promise<Story>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface Story {
  ID: string;
  Created: string;
  Modified: string;
  AccountId: string;
  CreatedBy: string;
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
  PostlogId: string | null;
  ShareCount: number;
  AltTexts: string | null;
  VideoTitle: string | null;
  VideoPreview: string | null;
  VideoSubtitle: string | null;
  PreviewFrame: number | null;
  WorkflowId: string | null;
  Messages: Record<string, StoryMessage>;
  Media: Record<string, unknown>;
  Topics: Record<
    string,
    {
      Id: string;
      Name: string;
    }
  >;
  Tags: Array<{
    Id: string;
    Tag: string;
  }>;
  Postlog: StoryPostlog | null;
}
interface StoryListItem extends Omit<Story, 'Messages' | 'Media' | 'Topics' | 'Tags' | 'Postlog'> {
  Messages: StoryMessage[];
  Media: unknown[];
  Topics: string[];
  Tags: string[];
  Postlog: [];
  PreviewStatus: 'draft' | 'pending' | 'rejected' | 'scheduled' | 'published' | 'expired';
  ResharePostAuthor: StoryRepostAuthor | null;
  SharedBy?: Array<{
    Id: string;
    Name: string;
    PictureUrl: string | null;
    Email: string;
  }>;
}
interface StoryListParams {
  boardId?: string | undefined;
  status?: 'draft' | 'scheduled' | 'published' | 'expired' | undefined;
  approveStatus?: 'pending' | 'rejected' | 'approved' | undefined;
  createdBy?: string | readonly string[] | undefined;
  topicIds?: string | readonly string[] | undefined;
  tagIds?: string | undefined;
  isFeatured?: Flag | undefined;
  isRepost?: Flag | undefined;
  q?: string | undefined;
  _page?: number | undefined;
  _count?: number | undefined;
  _order?:
    | `${'created' | 'publishDate' | 'expirationDate' | 'shareCount' | 'isFeatured'}${'' | ',0' | ',1'}`
    | undefined;
}
interface StoryMessage {
  Id: string;
  Network: string;
  Message: string;
  Type: string;
  Mentions: {
    Id: string;
    Text: string;
  }[];
  AltTexts: string[];
  LinkTitle: string;
  LinkUrl: string;
  Description: string;
  ImageUrl: string;
  VideoPreview: string | null;
  VideoTitle: string | null;
  VideoSubtitle: string | null;
  PreviewFrame: number | null;
  Media: unknown[];
}
interface StoryPostlog {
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
interface StoryRepostAuthor {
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
interface Stream {
  Id: string;
  Created: string;
  Name: string;
  Network: string;
  Type: string;
  StreamTabId: string | null;
  CredentialId: string | null;
  Position: number;
}
interface StreamListParams {
  streamTabId?: string | undefined;
  _page?: number | undefined;
  _count?: number | undefined;
  _order?: `${'position' | 'created'}${'' | ',0' | ',1'}` | undefined;
}
interface StreamTab {
  Id: string;
  Name: string;
  Status: string;
  Created: string;
}
interface StreamTabListParams {
  _page?: number | undefined;
  _count?: number | undefined;
  _order?: `${'name' | 'created'}${'' | ',0' | ',1'}` | undefined;
}
declare class StreamTabsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<StreamTab>;
  list(params?: StreamTabListParams, options?: CallOptions): Promise<Page<StreamTab>>;
  listAll(
    params?: Omit<StreamTabListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<StreamTab, void, undefined>;
  create(params: CreateStreamTabParams, options?: CallOptions): Promise<StreamTab>;
  update(id: string, params: UpdateStreamTabParams, options?: CallOptions): Promise<StreamTab>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
type StreamType = 'keyword' | 'mention' | 'feed' | 'favorite' | 'home' | 'page' | 'tags';
declare class StreamsNamespace {
  readonly tabs: StreamTabsResource;
  readonly streams: StreamsResource;
  constructor(httpClient: BaseHttpClient);
}
declare class StreamsResource extends BaseResource {
  list(params?: StreamListParams, options?: CallOptions): Promise<Page<Stream>>;
  listAll(
    params?: Omit<StreamListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Stream, void, undefined>;
  create(params: CreateStreamParams, options?: CallOptions): Promise<Stream>;
  updatePosition(
    id: string,
    params: UpdateStreamPositionParams,
    options?: CallOptions,
  ): Promise<Stream>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface Tag {
  Id: string;
  Created: string;
  Modified?: string;
  AccountId?: string;
  Tag: string;
  LastUsedDate: string;
}
interface TagListParams extends Omit<PaginationParams, '_count' | '_order'> {
  _count?: number | undefined;
  _order?: TagOrder | undefined;
}
type TagOrder = SortOrder<'id' | 'tag' | 'created' | 'lastUsed'>;
declare class TagsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Tag>;
  list(params?: TagListParams, options?: CallOptions): Promise<Page<Tag>>;
  listAll(
    params?: Omit<TagListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Tag, void, undefined>;
  create(params: CreateTagParams, options?: CallOptions): Promise<Tag>;
  update(id: string, params: UpdateTagParams, options?: CallOptions): Promise<Tag>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface TargetingPreset {
  Id: string;
  CredentialId: string;
  AccountId: string;
  Name: string;
  CompanySize: string[] | null;
  Industry: string[] | null;
  Function: string[] | null;
  Seniority: string[] | null;
  Geography: Array<{
    value: string;
    name: string;
  }> | null;
  Language: string[] | null;
  Gender: string | null;
  MinAge: number;
  MaxAge: number;
  Education: number;
  Interests: Array<{
    id: string;
    name: string;
  }> | null;
}
interface TargetingPresetListParams {
  _page?: number | undefined;
  _count?: number | undefined;
}
interface Team {
  Id: string;
  Created: string;
  Modified: string;
  Name: string;
}
declare class TeamEntitiesResource extends BaseResource {
  list(entityId: string, options?: CallOptions): Promise<Team[]>;
  create(entityId: string, params: CreateTeamEntitiesParams, options?: CallOptions): Promise<void>;
  delete(entityId: string, params: DeleteTeamEntitiesParams, options?: CallOptions): Promise<void>;
}
declare class TeamsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Team>;
  list(options?: CallOptions): Promise<Page<Team>>;
  listAll(options?: CallOptions): AsyncGenerator<Team, void, undefined>;
  create(params: CreateTeamParams, options?: CallOptions): Promise<Team>;
  update(id: string, params: UpdateTeamParams, options?: CallOptions): Promise<Team>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface Topic {
  Id: string;
  Name: string;
  BoardId: string;
  Used: number;
  Subscribers: number;
  LastUsedDate: string;
  CustomFields: Array<{
    FieldId: string;
    FieldName: string;
    Options: Array<{
      ID: string;
      Value: string;
    }>;
  }>;
}
interface TopicListParams {
  q?: string | undefined;
  boardId?: string | undefined;
  _page?: number | undefined;
  _count?: number | undefined;
  _order?:
    | `${'id' | 'name' | 'used' | 'subscribers' | 'lastUsed' | 'created'}${'' | ',0' | ',1'}`
    | undefined;
}
declare class TopicsResource extends BaseResource {
  list(params?: TopicListParams, options?: CallOptions): Promise<Page<Topic>>;
  listAll(
    params?: Omit<TopicListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Topic, void, undefined>;
  create(params: CreateTopicParams, options?: CallOptions): Promise<BoardTopic | null>;
  update(id: string, params: UpdateTopicParams, options?: CallOptions): Promise<BoardTopic>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
type UpdateAdvocateParams = AdvocateChanges & {
  boardId: string;
};
interface UpdateCampaignParams {
  name?: string | undefined;
  url?: string | undefined;
  status?: 'active' | 'paused' | 'archived' | undefined;
  tagIds?: string | undefined;
}
interface UpdateCnameParams {
  cname: string;
}
interface UpdateConversationTagParams {
  tag: string;
}
interface UpdateCustomCalendarEventParams {
  title?: string | undefined;
  description?: string | undefined;
  startDate?: number | undefined;
  endDate?: number | undefined;
  campaignIds?: readonly string[] | undefined;
}
interface UpdateIntegrationParams {
  cnameId?: string | undefined;
  state?: IntegrationState | undefined;
  settings?: IntegrationSettings | undefined;
}
interface UpdateLinkParams {
  longUrl: string;
}
interface UpdateMediaParams {
  folderId?: string | undefined;
}
interface UpdateMessageParams {
  message?: string | undefined;
  linkUrl?: string | undefined;
  linkTitle?: string | undefined;
  description?: string | undefined;
  imageUrl?: string | undefined;
  media?: string | undefined;
  title?: string | undefined;
  tagIds?: string | undefined;
  tags?: readonly string[] | undefined;
}
interface UpdateNotificationParams {
  EmailDaily?: Flag | undefined;
  EmailWeekly?: Flag | undefined;
  EmailCampaignComplete?: Flag | undefined;
  EmailPostFailed?: Flag | undefined;
  EmailFirstCommentPublishingFailed?: Flag | undefined;
  EmailNoteMention?: Flag | undefined;
  EmailSocialListeningWeekly?: Flag | undefined;
  EmailApprovalStepItemAdded?: Flag | undefined;
  EmailApprovalItemRejected?: Flag | undefined;
  EmailApprovalItemApproved?: Flag | undefined;
  EmailApprovalItemRemoved?: Flag | undefined;
  EmailApprovalItemDeleted?: Flag | undefined;
  EmailPostExpired?: Flag | undefined;
  EmailExpiredPostRemoved?: Flag | undefined;
  EmailPostExpirationReminder?: Flag | undefined;
  EmailStepApproversListChanged?: Flag | undefined;
  EmailOnNewAssignment?: Flag | undefined;
  EmailOnAssignmentUpdated?: Flag | undefined;
  EmailOnNoteAdded?: Flag | undefined;
  EmailOnNoteMention?: Flag | undefined;
  EmailOnStatusChange?: Flag | undefined;
  SendDailyEmailReport?: Flag | undefined;
}
interface UpdatePostParams {
  messageId?: string | undefined;
  credentialIds?: string | undefined;
  startDateTime?: number | undefined;
  status?: 'pending' | 'inqueue' | 'draft' | 'inqueue-draft' | undefined;
  targetingPresetId?: string | undefined;
  firstComment?: FirstCommentInput | null | undefined;
}
interface UpdateSocialProfileParams {
  displayName?: string | undefined;
  nativePostsEnabled?: Flag | undefined;
}
interface UpdateStoryParams {
  boardId?: string | undefined;
  title?: string | undefined;
  description?: string | undefined;
  campaignId?: string | undefined;
  mediaIds?: string | undefined;
  link?: string | undefined;
  messageIds?: string | undefined;
  topicIds?: string | undefined;
  tagIds?: string | undefined;
  tags?: readonly string[] | undefined;
  publishDatetime?: number | undefined;
  expirationDatetime?: number | undefined;
  isDraft?: Flag | undefined;
  isFeatured?: Flag | undefined;
  workflowId?: string | undefined;
}
interface UpdateStreamPositionParams {
  position: number;
}
interface UpdateStreamTabParams {
  name: string;
}
interface UpdateTagParams {
  tag: string;
}
interface UpdateTeamParams {
  name: string;
}
interface UpdateTopicParams {
  name: string;
}
interface UpdateUserParams {
  firstName?: string | undefined;
  lastName?: string | undefined;
  email?: string | undefined;
  password?: string | undefined;
  timezone?: string | undefined;
  language?: UserLanguage | undefined;
}
interface UpdateWebhookConfigParams {
  event?: string | undefined;
  name?: string | undefined;
  url?: string | undefined;
  description?: string | undefined;
  isEnabled?: Flag | undefined;
}
interface Upload {
  Id: string;
  Created: string;
  Modified: string;
  CreatedBy: string;
  Status: UploadStatus;
  Name: string;
  MimeType: string;
  TotalSize: number;
  Downloaded: number;
  Source: string;
  LastError: string | null;
  Attempts: number;
  MediaId: string | null;
}
interface UploadListParams extends Omit<PaginationParams, '_count' | '_order'> {
  _count?: number | undefined;
  status?: UploadStatus | undefined;
  source?: string | undefined;
}
type UploadStatus = 'pending' | 'failed' | 'complete';
declare class UploadsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Upload>;
  list(params?: UploadListParams, options?: CallOptions): Promise<Page<Upload>>;
  listAll(
    params?: Omit<UploadListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Upload, void, undefined>;
  create(params: CreateUploadParams, options?: CallOptions): Promise<Upload>;
  validateVideo(
    mediaId: string,
    options?: CallOptions,
  ): Promise<Record<string, VideoValidation> | null>;
}
interface User {
  Id: string;
  Created: string;
  Modified: string;
  Status: string;
  Name: string;
  FirstName: string;
  LastName: string;
  Email: string;
  Gender: string | null;
  PictureUrl: string | null;
  LastLogin: string;
  LastBoardLogin: string;
  HasBrowserExtension: number | '';
  LinkedInId: string;
  LinkedInName: string;
  LinkedInImageUrl: string;
  TwitterId: string;
  TwitterName: string;
  TwitterImageUrl: string;
  FacebookId: string;
  FacebookName: string;
  FacebookImageUrl: string;
  PrimaryAccountId: string | null;
  Timezone: string;
  Language: string;
  Teams?: Array<{
    Id: string;
    Name: string;
  }>;
}
type UserLanguage = 'de' | 'en' | 'es' | 'fr' | 'ja' | 'nl' | 'pt';
interface UserListItem {
  Id: string;
  Name: string;
  Email: string;
  LastLogin: string;
  Role: string;
  Timezone: string;
  Language: string;
}
interface UserListParams extends Omit<PaginationParams, '_order'> {
  q?: string | undefined;
  _order?: UserOrder | undefined;
}
type UserOrder = SortOrder<'name' | 'email'>;
type UserRole = 'admin' | 'publisher' | 'contributor' | 'read';
declare class UsersResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<User>;
  list(params?: UserListParams, options?: CallOptions): Promise<Page<UserListItem>>;
  listAll(
    params?: Omit<UserListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<UserListItem, void, undefined>;
  create(params: CreateUserParams, options?: CallOptions): Promise<User>;
  update(id: string, params: UpdateUserParams, options?: CallOptions): Promise<User>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface VideoValidation {
  isValid: boolean;
  errors: Record<string, string>;
}
interface WebhookConfig {
  Id: string;
  Name: string;
  Description: string;
  Event: string;
  Url: string;
  UrlHash: string;
  IsEnabled: boolean;
  Secret: string;
  AccountId: string;
  CreatedBy: string;
  Created: string;
  Modified: string;
  Deleted: string;
}
interface WebhookConfigListItem {
  Id: string;
  Name: string;
  Description: string;
  Event: string;
  Url: string;
  LastExecutionDate: string;
  IsEnabled: 0 | 1;
  Secret: string;
  Created: string;
  Modified: string;
}
interface WebhookConfigListParams {
  event?: string | undefined;
  name?: string | undefined;
  url?: string | undefined;
  _order?: WebhookOrder | undefined;
  _page?: number | undefined;
  _count?: 20 | 25 | 50 | 100 | undefined;
}
declare class WebhookConfigsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<WebhookConfig>;
  list(
    params?: WebhookConfigListParams,
    options?: CallOptions,
  ): Promise<Page<WebhookConfigListItem>>;
  listAll(
    params?: Omit<WebhookConfigListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<WebhookConfigListItem, void, undefined>;
  create(params: CreateWebhookConfigParams, options?: CallOptions): Promise<WebhookConfig>;
  update(
    id: string,
    params: UpdateWebhookConfigParams,
    options?: CallOptions,
  ): Promise<WebhookConfig>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface WebhookEventSample {
  Event: string;
  Sample: Record<string, unknown> | Array<Record<string, unknown>>;
}
declare class WebhookEventsResource extends BaseResource {
  list(options?: CallOptions): Promise<string[]>;
  get(event: string, options?: CallOptions): Promise<WebhookEventSample>;
}
interface WebhookLogEntry {
  Id: string;
  WebhookPayloadId: string;
  WebhookRequestId: string;
  Created: string;
  ResponseCode: number;
  ExecutionTime: number;
  Error: string | null;
  Payload: string;
}
interface WebhookLogListParams {
  _page?: number | undefined;
  _count?: 20 | 25 | 50 | 100 | undefined;
  _order?: WebhookLogOrder | undefined;
}
type WebhookLogOrder = SortOrder<'id' | 'created' | 'responseCode' | 'executionTime'>;
declare class WebhookLogResource extends BaseResource {
  list(
    webhookId: string,
    params?: WebhookLogListParams,
    options?: CallOptions,
  ): Promise<Page<WebhookLogEntry>>;
  listAll(
    webhookId: string,
    params?: Omit<WebhookLogListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<WebhookLogEntry, void, undefined>;
}
type WebhookOrder = SortOrder<
  'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'
>;
interface Workflow {
  Id: string;
  Created: string;
  Name: string;
  Status: 'active' | 'inactive';
  Steps?: WorkflowStep[];
}
interface WorkflowApprovalAction {
  UserId: string;
  Date: string;
  StepId: string;
  State: 'item-approved' | 'item-rejected';
}
interface WorkflowApprover {
  Id: string;
  Created: string;
  Name: string;
  Email: string;
}
interface WorkflowDetail extends Omit<Workflow, 'Status'> {
  Status: 'active' | 'inactive' | 'deleted';
}
interface WorkflowGetParams {
  withSteps?: Flag | undefined;
}
type WorkflowItem = {
  Id: string;
  CreatedBy: string;
  Status: string | null;
  StepId: string;
  WorkflowId: string;
  ApprovedBy?: string;
  RejectedBy?: string;
  History?: Record<string, WorkflowApprovalAction[]>;
} & (
  | {
      PostId: string;
      MessageId?: never;
      StoryId?: never;
    }
  | {
      MessageId: string;
      PostId?: never;
      StoryId?: never;
    }
  | {
      StoryId: string;
      PostId?: never;
      MessageId?: never;
    }
);
interface WorkflowItemAuthor {
  Id: string;
  Name: string;
  Email: string;
  LastLogin: string;
}
interface WorkflowItemListParams {
  _page?: number | undefined;
  _count?: number | undefined;
  stepId?: string | undefined;
  workflowId?: string | undefined;
  withHistory?: Flag | undefined;
  withAuthors?: Flag | undefined;
  withSteps?: Flag | undefined;
}
interface WorkflowItemListResponse extends Page<WorkflowItem> {
  Authors?: Record<string, WorkflowItemAuthor>;
  Steps?: Record<string, WorkflowStep>;
}
interface WorkflowItemNote {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  UserId: string;
  Status: string;
  EntityId: string;
  Text: string;
  AdditionalData: unknown | null;
}
interface WorkflowItemNoteListResponse {
  Authors: Record<string, WorkflowNoteAuthor>;
  Notes: WorkflowItemNote[];
}
declare class WorkflowItemNotesResource extends BaseResource {
  list(itemId: string, options?: CallOptions): Promise<WorkflowItemNoteListResponse>;
  create(itemId: string, note: string, options?: CallOptions): Promise<WorkflowItemNote>;
}
declare class WorkflowItemsResource extends BaseResource {
  list(params?: WorkflowItemListParams, options?: CallOptions): Promise<WorkflowItemListResponse>;
  create(params: CreateWorkflowItemParams, options?: CallOptions): Promise<WorkflowItem>;
  approve(
    id: string,
    params?: ApproveRejectParams,
    options?: CallOptions,
  ): Promise<WorkflowItem | undefined>;
  reject(
    id: string,
    params?: ApproveRejectParams,
    options?: CallOptions,
  ): Promise<WorkflowItem | undefined>;
  delete(id: string, options?: CallOptions): Promise<void>;
}
interface WorkflowListParams {
  withSteps?: Flag | undefined;
}
type WorkflowNoteAuthor = WorkflowItemAuthor;
interface WorkflowStep {
  Id: string;
  Created: string;
  WorkflowId: string;
  Name: string;
  MustBeApprovedByEveryone: boolean;
  Approvers: WorkflowApprover[];
}
interface WorkflowStepListParams {
  workflowId?: string | undefined;
}
declare class WorkflowStepsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<WorkflowStep>;
  list(params?: WorkflowStepListParams, options?: CallOptions): Promise<WorkflowStep[]>;
}
declare class WorkflowsResource extends BaseResource {
  get(id: string, params?: WorkflowGetParams, options?: CallOptions): Promise<WorkflowDetail>;
  list(params?: WorkflowListParams, options?: CallOptions): Promise<Workflow[]>;
}
export {
  type AccountNamespace,
  type AdvocacyNamespace,
  type Advocate,
  type AdvocateAgent,
  type AdvocateChanges,
  type AdvocateCustomField,
  type AdvocateCustomFieldAnswer,
  type AdvocateGetParams,
  type AdvocateLeaderboardRank,
  type AdvocateListAllParams,
  type AdvocateListItem,
  type AdvocateListParams,
  type AdvocateProfile,
  type AdvocateRanks,
  type AdvocateShare,
  type AdvocateShareAmountOperator,
  type AdvocatesResource,
  type AnalyticsNamespace,
  type ApprovalsNamespace,
  type ApproveRejectParams,
  type AssignConversationParams,
  type BaseHttpClient,
  type Board,
  type BoardConfig,
  type BoardCustomField,
  type BoardMessagesResource,
  type BoardTopic,
  type BoardsResource,
  type BulkInviteAdvocateEntry,
  type BulkInviteAdvocateError,
  type BulkInviteAdvocatesParams,
  type BulkInviteAdvocatesResponse,
  type BulkUpdateAdvocateEntry,
  type BulkUpdateAdvocatesParams,
  type BulkUpdateAdvocatesResponse,
  type CalendarCampaign,
  type CalendarCommentLog,
  type CalendarCredential,
  type CalendarCustomEventsResource,
  type CalendarFilters,
  type CalendarFirstComment,
  type CalendarMedia,
  type CalendarMessage,
  type CalendarParams,
  type CalendarPost,
  type CalendarPostlog,
  type CalendarResource,
  type CalendarResponse,
  type CallOptions,
  type Campaign,
  type CampaignGetParams,
  type CampaignListItem,
  type CampaignListParams,
  type CampaignOrder,
  type CampaignStatus,
  type CampaignsResource,
  type CannedResponse,
  type CannedResponseAuthor,
  type CannedResponseListParams,
  type CannedResponseVisibility,
  type CannedResponsesResource,
  type ChangePostCampaignParams,
  type Click,
  type ClickListParams,
  type ClickOrder,
  type ClicksResource,
  type Cname,
  type CnameListParams,
  type CnamesResource,
  type Comment,
  type CommentListParams,
  type CommentsByPostlogParams,
  type CommentsResource,
  type Conversation,
  type ConversationAssignment,
  type ConversationItemType,
  type ConversationListParams,
  type ConversationNote,
  type ConversationStatus,
  type ConversationTag,
  type ConversationTagListParams,
  type ConversationTagOrder,
  type ConversationTagPageSize,
  type ConversationTagRef,
  type ConversationTagsResource,
  type ConversationTimeline,
  type ConversationTimelineContent,
  type ConversationTimelineEvent,
  type ConversationTimelineParams,
  type ConversationsResource,
  type ConversionTag,
  type ConversionTagListParams,
  type ConversionTagOrder,
  type ConversionTagsResource,
  type CreateBoardMessageParams,
  type CreateCampaignParams,
  type CreateCannedResponseParams,
  type CreateCnameParams,
  type CreateCustomCalendarEventParams,
  type CreateFolderParams,
  type CreateIntegrationParams,
  type CreateMediaParams,
  type CreateMessageParams,
  type CreateNormalStoryParams,
  type CreatePostParams,
  type CreateRepostStoryParams,
  type CreateSalesforceCaseParams,
  type CreateStoryParams,
  type CreateStreamParams,
  type CreateStreamTabParams,
  type CreateTagParams,
  type CreateTeamEntitiesParams,
  type CreateTeamParams,
  type CreateTopicParams,
  type CreateUploadParams,
  type CreateUserParams,
  type CreateWebhookConfigParams,
  type CreateWorkflowItemParams,
  type CreatedCampaign,
  type CustomCalendarEvent,
  type CustomCalendarEventCampaign,
  type CustomCalendarEventListParams,
  type Dashboard,
  type DashboardDatePeriod,
  type DashboardListItem,
  type DashboardListParams,
  type DashboardListResponse,
  type DashboardReportData,
  type DashboardReportParams,
  type DashboardReportWidget,
  type DashboardTextWidget,
  type DashboardVisibility,
  type DashboardWidget,
  type DashboardsResource,
  type DeleteBoardMessageParams,
  type DeleteTeamEntitiesParams,
  type EventsNamespace,
  type ExportDestination,
  type ExportDetail,
  type ExportItem,
  type ExportListParams,
  type ExportOrder,
  type ExportsResource,
  type FirstComment,
  type FirstCommentInput,
  type Flag,
  type Folder,
  type FolderListParams,
  type FoldersResource,
  type FollowerDataPoint,
  type FollowersParams,
  type FollowersResource,
  type HttpMethod,
  type InboxNamespace,
  type Integration,
  type IntegrationActionResult,
  type IntegrationAssets,
  type IntegrationGetParams,
  type IntegrationListItem,
  type IntegrationListParams,
  type IntegrationSettings,
  type IntegrationState,
  type IntegrationStatus,
  type IntegrationType,
  type IntegrationsResource,
  type InviteAdvocateBase,
  type InviteAdvocateParams,
  type InviteAdvocatesResponse,
  type InvitedAdvocateUser,
  type Lead,
  type LeadActivitiesResource,
  type LeadActivity,
  type LeadActivityListParams,
  type LeadActivityListResponse,
  type LeadLinksResource,
  type LeadListParams,
  type LeadProfile,
  type LeadRemoteLink,
  type LeadsNamespace,
  type LeadsResource,
  type Link,
  type LinkListItem,
  type LinkListParams,
  type LinkRecord,
  type LinksResource,
  type MeResponse,
  type MediaItem,
  type MediaListItem,
  type MediaListParams,
  type MediaNamespace,
  type MediaResource,
  type MediaType,
  type Message,
  type MessageGetParams,
  type MessageListAllParams,
  type MessageListFilter,
  type MessageListItem,
  type MessageListParams,
  type MessageMedia,
  type MessageOrder,
  type MessagesResource,
  type Network,
  type NewBulkInviteAdvocateEntry,
  type NewInviteAdvocateParams,
  type NotificationSettings,
  type NotificationsResource,
  OktopostAbortError,
  type OktopostApiCodes,
  OktopostApiError,
  type OktopostApiErrorOptions,
  type OktopostApiErrors,
  OktopostArgumentError,
  OktopostAuthError,
  type OktopostConfig,
  OktopostConfigError,
  OktopostConnectionError,
  OktopostError,
  type OktopostErrorOptions,
  type OktopostHook,
  OktopostHookError,
  OktopostNotFoundError,
  OktopostPermissionError,
  OktopostRateLimitError,
  type OktopostRateLimitErrorOptions,
  type OktopostRateLimitKind,
  type OktopostRequestInfo,
  OktopostResponseBodyError,
  type OktopostResponseInfo,
  OktopostTimeoutError,
  type Page,
  type PaginationParams,
  type Post,
  type PostAnalyticsResource,
  type PostAnalyticsStats,
  type PostGetParams,
  type PostListParams,
  type PostLogResource,
  type PostOrder,
  type PostSource,
  type PostStats,
  type PostStatus,
  type Postlog,
  type PostlogGetParams,
  type PostlogStats,
  type PostsResource,
  type PublishingNamespace,
  type ReBulkInviteAdvocateEntry,
  type ReInviteAdvocateParams,
  type ReplaceLeadLinkParams,
  type ReplyConversationParams,
  type RequestOptions,
  type SocialNetwork,
  type SocialProfile,
  type SocialProfileListParams,
  type SocialProfilesResource,
  type SortOrder,
  type StoriesResource,
  type Story,
  type StoryListItem,
  type StoryListParams,
  type StoryMessage,
  type StoryPostlog,
  type StoryRepostAuthor,
  type Stream,
  type StreamListParams,
  type StreamTab,
  type StreamTabListParams,
  type StreamTabsResource,
  type StreamType,
  type StreamsNamespace,
  type StreamsResource,
  type Tag,
  type TagListParams,
  type TagOrder,
  type TagsResource,
  type TargetingPreset,
  type TargetingPresetListParams,
  type Team,
  type TeamEntitiesResource,
  type TeamsResource,
  type Topic,
  type TopicListParams,
  type TopicsResource,
  type UpdateAdvocateParams,
  type UpdateCampaignParams,
  type UpdateCnameParams,
  type UpdateConversationTagParams,
  type UpdateCustomCalendarEventParams,
  type UpdateIntegrationParams,
  type UpdateLinkParams,
  type UpdateMediaParams,
  type UpdateMessageParams,
  type UpdateNotificationParams,
  type UpdatePostParams,
  type UpdateSocialProfileParams,
  type UpdateStoryParams,
  type UpdateStreamPositionParams,
  type UpdateStreamTabParams,
  type UpdateTagParams,
  type UpdateTeamParams,
  type UpdateTopicParams,
  type UpdateUserParams,
  type UpdateWebhookConfigParams,
  type Upload,
  type UploadListParams,
  type UploadStatus,
  type UploadsResource,
  type User,
  type UserLanguage,
  type UserListItem,
  type UserListParams,
  type UserOrder,
  type UserRole,
  type UsersResource,
  type VideoValidation,
  type WebhookConfig,
  type WebhookConfigListItem,
  type WebhookConfigListParams,
  type WebhookConfigsResource,
  type WebhookEventSample,
  type WebhookEventsResource,
  type WebhookLogEntry,
  type WebhookLogListParams,
  type WebhookLogOrder,
  type WebhookLogResource,
  type WebhookOrder,
  type Workflow,
  type WorkflowApprovalAction,
  type WorkflowApprover,
  type WorkflowDetail,
  type WorkflowGetParams,
  type WorkflowItem,
  type WorkflowItemAuthor,
  type WorkflowItemListParams,
  type WorkflowItemListResponse,
  type WorkflowItemNote,
  type WorkflowItemNoteListResponse,
  type WorkflowItemNotesResource,
  type WorkflowItemsResource,
  type WorkflowListParams,
  type WorkflowNoteAuthor,
  type WorkflowStep,
  type WorkflowStepListParams,
  type WorkflowStepsResource,
  type WorkflowsResource,
};

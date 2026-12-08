export declare class AccountNamespace {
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
interface AddBoardMessageParams {
  boardId: string;
  messageId: string;
  startDate?: string;
  expireDate?: string;
  important?: 0 | 1;
  topicIds?: string;
}
interface AddTeamEntitiesParams {
  teamIds: string;
}
export declare class AdvocacyNamespace {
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
      customFields?: Record<string, string>;
    }
  | {
      role?: string;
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
  boardId?: string;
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
  _order?: `${'name' | 'email' | 'lastboardlogin' | 'lastseen' | 'shares' | 'role' | `0CF${string}`}${'' | ',0' | ',1'}`;
  q?: string;
  email?: string;
} & (
  | {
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
      boardId: string;
      role?: string | string[];
      customFields?: Record<string, string | string[]>;
      leaderboard?: string | string[];
      sharesPeriod?: number;
      shareAmountOperator?: AdvocateShareAmountOperator;
      shareAmountValue?: number;
    } & (
      | {
          lastSeen?: number;
          notSeen?: undefined;
          neverSeen?: false;
        }
      | {
          lastSeen?: undefined;
          notSeen?: number;
          neverSeen?: false;
        }
      | {
          lastSeen?: undefined;
          notSeen?: undefined;
          neverSeen?: boolean;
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
    _count?: number;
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
  share:
    | {
        Rank: number;
        TotalRanks: number;
        Metric: number;
      }
    | []
    | null;
  click:
    | {
        Rank: number;
        TotalRanks: number;
        Metric: number;
      }
    | []
    | null;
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
  Picture: string | null;
  Type: string;
  Media: unknown | null;
  StartDateTime: string;
  EndDateTime: string;
  Status: string;
  Source: string;
  TargetGeo: string;
}
type AdvocateShareAmountOperator = '==' | '!=' | '>' | '>=' | '<' | '<=';
export declare class AdvocatesResource extends BaseResource {
  get(id: string, params?: AdvocateGetParams, options?: CallOptions): Promise<Advocate>;
  list(
    params?: AdvocateListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<AdvocateListItem>>;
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
  delete(id: string, boardId: string, options?: CallOptions): Promise<BaseApiResponse>;
}
export declare class AnalyticsNamespace {
  readonly postAnalytics: PostAnalyticsResource;
  readonly followers: FollowersResource;
  readonly clicks: ClicksResource;
  readonly exports: ExportsResource;
  readonly dashboards: DashboardsResource;
  constructor(httpClient: BaseHttpClient);
}
export declare class ApprovalsNamespace {
  readonly workflows: WorkflowsResource;
  readonly workflowSteps: WorkflowStepsResource;
  readonly workflowItems: WorkflowItemsResource;
  readonly workflowItemNotes: WorkflowItemNotesResource;
  constructor(httpClient: BaseHttpClient);
}
interface ApproveRejectParams {
  note?: string;
  stepId?: string;
}
interface AssignConversationParams {
  assignee_id: string;
  note?: string;
}
interface BaseApiResponse {
  Result: boolean;
  Errors?: OktopostApiErrors;
}
export declare class BaseHttpClient {
  private readonly config;
  private readonly authHeader;
  private readonly rateLimiter;
  private readonly fetchFn;
  constructor(config: HttpClientConfig);
  get<T>(path: string, query?: object, options?: CallOptions): Promise<T>;
  post<T>(path: string, body?: object, options?: CallOptions): Promise<T>;
  put<T>(path: string, query?: object, options?: CallOptions): Promise<T>;
  delete<T>(path: string, query?: object, options?: CallOptions): Promise<T>;
  request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>;
  private handleResponse;
  private buildUrl;
}
export declare abstract class BaseResource {
  protected readonly httpClient: BaseHttpClient;
  constructor(httpClient: BaseHttpClient);
  protected autoPaginate<T>(
    path: string,
    params?: object,
    options?: CallOptions,
    pageSize?: number,
  ): AsyncGenerator<T, void, undefined>;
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
export declare class BoardMessagesResource extends BaseResource {
  add(params: AddBoardMessageParams, options?: CallOptions): Promise<BaseApiResponse>;
  remove(params: RemoveBoardMessageParams, options?: CallOptions): Promise<BaseApiResponse>;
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
export declare class BoardsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Board>;
  list(options?: CallOptions): Promise<PaginatedApiResponse<Board>>;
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
  users: BulkInviteAdvocateEntry[];
  message?: string;
}
interface BulkInviteAdvocatesResponse {
  Result: boolean;
  Users: InvitedAdvocateUser[];
  Errors?: BulkInviteAdvocateError[];
}
type BulkUpdateAdvocateEntry = AdvocateChanges & {
  userId: string;
};
interface BulkUpdateAdvocatesParams {
  boardId: string;
  users: BulkUpdateAdvocateEntry[];
}
interface BulkUpdateAdvocatesResponse {
  Users: InvitedAdvocateUser[];
  Errors: BulkInviteAdvocateError[];
}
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
export declare class CalendarCustomEventsResource extends BaseResource {
  list(
    params?: CustomCalendarEventListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<CustomCalendarEvent>>;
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
    params: UpdateCustomCalendarEventParams,
    options?: CallOptions,
  ): Promise<CustomCalendarEvent>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
interface CalendarFilters {
  campaigns?: string[];
  campaignTags?: string[];
  credentials?: string[];
  messages?: string[];
  messageTags?: string[];
  networks?: string[];
  postSources?: string[];
  statuses?: string[];
  teams?: string[];
  users?: string[];
  hasFirstComment?: boolean;
  promotion?: Array<'promoted' | 'organic' | 'unknown'>;
  showArchived?: boolean;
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
  CampaignId: string;
  Clicks: number;
  Converts: number;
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
  PollData?: Record<string, unknown>;
}
interface CalendarParams {
  fromDate: string;
  toDate: string;
  filters?: CalendarFilters;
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
  Source: string;
  StartDateTime: string;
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
export declare class CalendarResource extends BaseResource {
  readonly customEvents: CalendarCustomEventsResource;
  constructor(httpClient: BaseHttpClient);
  get(params: CalendarParams, options?: CallOptions): Promise<CalendarResponse>;
}
interface CalendarResponse {
  Result: boolean;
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
  Status: CampaignStatus;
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
  withTags?: 0 | 1;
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
  Status: CampaignStatus;
  Comments: number;
  IsAutoGenerated: 0 | 1;
  PostsSent: number;
  PendingAppPosts?: number;
  PendingBoardPosts?: number;
  Tags?: string[];
}
interface CampaignListParams extends Omit<PaginationParams, '_count' | '_order'> {
  _count?: number;
  _order?: CampaignOrder;
  q?: string;
  status?:
    | CampaignStatus
    | `${CampaignStatus},${CampaignStatus}`
    | `${CampaignStatus},${CampaignStatus},${CampaignStatus}`
    | `${CampaignStatus},${CampaignStatus},${CampaignStatus},${CampaignStatus}`;
  withTags?: 0 | 1;
}
type CampaignOrder =
  | `${'created' | 'clicks' | 'converts' | 'comments' | 'name' | 'status' | 'q'}${'' | ',0' | ',1'}`
  | `${'created' | 'clicks' | 'converts' | 'comments' | 'name' | 'status' | 'q'}${'' | ',0' | ',1'}|${'created' | 'clicks' | 'converts' | 'comments' | 'name' | 'status' | 'q'}${'' | ',0' | ',1'}`
  | `${'created' | 'clicks' | 'converts' | 'comments' | 'name' | 'status' | 'q'}${'' | ',0' | ',1'}|${'created' | 'clicks' | 'converts' | 'comments' | 'name' | 'status' | 'q'}${'' | ',0' | ',1'}|${'created' | 'clicks' | 'converts' | 'comments' | 'name' | 'status' | 'q'}${'' | ',0' | ',1'}`;
type CampaignStatus = 'active' | 'paused' | 'archived' | 'complete';
export declare class CampaignsResource extends BaseResource {
  get(id: string, params?: CampaignGetParams, options?: CallOptions): Promise<Campaign>;
  list(
    params?: CampaignListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<CampaignListItem>>;
  listAll(
    params?: Omit<CampaignListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<CampaignListItem, void, undefined>;
  create(params: CreateCampaignParams, options?: CallOptions): Promise<CreatedCampaign>;
  update(id: string, params: UpdateCampaignParams, options?: CallOptions): Promise<Campaign>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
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
  _count?: number;
  _order?: `${'created' | 'updated' | 'createdBy' | 'name' | 'privacy'}${'' | ',0' | ',1'}`;
  q?: string;
}
type CannedResponseVisibility = 'shared' | 'private';
export declare class CannedResponsesResource extends BaseResource {
  list(
    params?: CannedResponseListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<CannedResponse>>;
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
  _page?: number;
  _count?: 10 | 25 | 50 | 100 | 200;
  _order?: ClickOrder;
  convertsOnly?: 0 | 1;
  messageId?: string;
  leadId?: string;
  campaignId?: string;
  visitorId?: string;
  before?: string;
  after?: string;
}
type ClickOrder =
  | `${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}`
  | `${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}|${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}`
  | `${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}|${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}|${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}`;
export declare class ClicksResource extends BaseResource {
  list(params?: ClickListParams, options?: CallOptions): Promise<PaginatedApiResponse<Click>>;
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
  _page?: number;
  _count?: number;
}
export declare class CnamesResource extends BaseResource {
  list(params?: CnameListParams, options?: CallOptions): Promise<PaginatedApiResponse<Cname>>;
  listAll(options?: CallOptions): AsyncGenerator<Cname, void, undefined>;
  create(params: CreateCnameParams, options?: CallOptions): Promise<Cname>;
  update(id: string, params: UpdateCnameParams, options?: CallOptions): Promise<Cname>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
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
  network?: string;
} & (
  | {
      beforeDate: string;
      beforeActivityId: string;
    }
  | {
      beforeDate?: never;
      beforeActivityId?: never;
    }
);
interface CommentsByPostlogParams {
  beforeDate: string;
  beforeCommentId: string;
}
export declare class CommentsResource extends BaseResource {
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
  type?: string;
  status?: string;
  network?: string;
  language?: string;
  assignee_id?: string;
  tag?: string;
  q?: string;
  _count?: number;
}
interface ConversationListResponse {
  Items: Conversation[];
  Total: number;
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
  q?: string;
  _page?: number;
  _count?: ConversationTagPageSize;
  _order?: ConversationTagOrder;
}
type ConversationTagOrder =
  | `${'created' | 'tag'}${'' | ',0' | ',1'}`
  | `${'created' | 'tag'}${'' | ',0' | ',1'}|${'created' | 'tag'}${'' | ',0' | ',1'}`
  | `${'created' | 'tag'}${'' | ',0' | ',1'}|${'created' | 'tag'}${'' | ',0' | ',1'}|${'created' | 'tag'}${'' | ',0' | ',1'}`;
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
export declare class ConversationTagsResource extends BaseResource {
  list(
    params?: ConversationTagListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<ConversationTag>>;
  listAll(
    params?: Omit<ConversationTagListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<ConversationTag, void, undefined>;
  get(id: string, options?: CallOptions): Promise<ConversationTag>;
  update(
    id: string,
    params: UpdateConversationTagParams,
    options?: CallOptions,
  ): Promise<BaseApiResponse>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
interface ConversationTimeline {
  Content: ConversationTimelineContent | null;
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
interface ConversationTimelineEntry {
  Id: string;
  Type: string;
  Created: string;
  Content: string;
  CreatedBy?: string;
}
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
  last_loaded_id?: string;
}
export declare class ConversationsResource extends BaseResource {
  list(params?: ConversationListParams, options?: CallOptions): Promise<ConversationListResponse>;
  get(id: string, options?: CallOptions): Promise<Conversation>;
  updateStatus(
    id: string,
    status: ConversationStatus,
    options?: CallOptions,
  ): Promise<BaseApiResponse>;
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
  updateTags(id: string, tags: string[], options?: CallOptions): Promise<ConversationTagRef[]>;
  reply(
    id: string,
    params: ReplyConversationParams,
    options?: CallOptions,
  ): Promise<BaseApiResponse>;
  createSalesforceCase(
    id: string,
    params: CreateSalesforceCaseParams,
    options?: CallOptions,
  ): Promise<BaseApiResponse>;
}
interface ConversionTag {
  Id: string;
  Tag: string;
  Value: string;
  Status: 'active' | 'inactive';
  Conversions: number;
}
interface ConversionTagListParams {
  _page?: number;
  _count?: 20 | 25 | 50 | 100;
  _order?: ConversionTagOrder;
}
type ConversionTagOrder =
  | `${'tag' | 'value' | 'status'}${'' | ',0' | ',1'}`
  | `${'tag' | 'value' | 'status'}${'' | ',0' | ',1'}|${'tag' | 'value' | 'status'}${'' | ',0' | ',1'}`
  | `${'tag' | 'value' | 'status'}${'' | ',0' | ',1'}|${'tag' | 'value' | 'status'}${'' | ',0' | ',1'}|${'tag' | 'value' | 'status'}${'' | ',0' | ',1'}`;
export declare class ConversionTagsResource extends BaseResource {
  list(
    params?: ConversionTagListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<ConversionTag>>;
  listAll(
    params?: Omit<ConversionTagListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<ConversionTag, void, undefined>;
}
interface CreateCampaignParams {
  name: string;
  url?: string;
  tagIds?: string;
}
interface CreateCannedResponseParams {
  name: string;
  content: string;
  visibility?: CannedResponseVisibility;
}
interface CreateCnameParams {
  cname: string;
}
interface CreateCustomCalendarEventParams {
  title: string;
  description?: string;
  startDate: number;
  endDate?: number;
  campaignIds?: string[];
}
interface CreateFolderParams {
  name: string;
  folderId?: string;
}
interface CreateIntegrationParams {
  type: IntegrationType;
  cnameId: string;
  settings?: IntegrationSettings;
}
interface CreateMediaParams {
  resource: string;
  folderId?: string;
}
interface CreateMessageParams {
  network: Network;
  campaignId: string;
  message: string;
  linkUrl?: string;
  linkTitle?: string;
  description?: string;
  imageUrl?: string;
  tagIds?: string;
  tags?: string[];
  media?: string;
  title?: string;
}
interface CreateNormalStoryParams {
  boardId?: string;
  title: string;
  description: string;
  campaignId: string;
  mediaIds?: string;
  link?: string;
  messageIds?: string;
  topicIds?: string;
  tagIds?: string;
  tags?: string[];
  publishDatetime?: number;
  expirationDatetime?: number;
  isDraft?: boolean;
  isFeatured?: boolean;
  workflowId?: string;
  postlogId?: never;
}
interface CreatePostParams {
  messageId: string;
  credentialIds: string;
  startDateTime?: number;
  status?: 'pending' | 'inqueue' | 'draft' | 'inqueue-draft';
  targetingPresetId?: string;
  workflowId?: string;
  firstComment?: FirstCommentInput;
}
interface CreateRepostStoryParams {
  postlogId: string;
  boardId?: string;
  title?: string;
  description?: string;
  campaignId?: string;
  topicIds?: string;
  tagIds?: string;
  tags?: string[];
  publishDatetime?: number;
  expirationDatetime?: number;
  isDraft?: boolean;
  isFeatured?: boolean;
  workflowId?: string;
  generateMessages?: boolean;
}
interface CreateSalesforceCaseParams {
  integration_id: string;
  case_owner?: string;
  contact_id?: string;
  case_description?: string;
}
type CreateStoryParams = CreateNormalStoryParams | CreateRepostStoryParams;
type CreateStreamParams = {
  streamTabId: string;
  credential: string;
  position?: number;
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
interface CreateTeamParams {
  name: string;
}
interface CreateTopicParams {
  boardId: string;
  name: string;
}
interface CreateUploadParams {
  source: string;
  name?: string;
  mimeType?: string;
}
interface CreateUserParams {
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  role: UserRole | `020${string}`;
  timezone?: string;
  language?: UserLanguage;
}
interface CreateWebhookConfigParams {
  event: string;
  name: string;
  url: string;
  description?: string;
  isEnabled?: 0 | 1;
  isHidden?: 0 | 1;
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
  _order?: 'created' | 'modified' | 'startDateTime';
  ids?: string[];
  campaignIds?: string[];
  after?: number;
  before?: number;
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
  _count?: number;
  _order?: `${'name' | 'description' | 'visibility' | 'createdBy' | 'creatorName' | 'createdOn' | 'linkSharingVisibility'}${'' | ',0' | ',1'}`;
  search?: string;
  visibility?: DashboardVisibility;
}
interface DashboardListResponse extends PaginatedApiResponse<DashboardListItem> {
  TotalUnfiltered: number;
}
interface DashboardReportData {
  Data: Array<Record<string, unknown>> | Record<string, unknown>;
  Entities?: Record<string, unknown>;
  Extended?: DashboardReportData;
}
interface DashboardReportParams {
  id: string;
  filter?: Record<string, unknown>;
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
export declare class DashboardsResource extends BaseResource {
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
export declare class EventsNamespace {
  readonly webhooks: WebhookConfigsResource;
  readonly webhookLog: WebhookLogResource;
  readonly webhookEvents: WebhookEventsResource;
  constructor(httpClient: BaseHttpClient);
}
interface ExportDestination {
  Email?: string;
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
  _page?: number;
  _order?: ExportOrder;
  status?: 'active' | 'inactive';
}
type ExportOrder =
  | `${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}`
  | `${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}|${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}`
  | `${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}|${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}|${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}`;
export declare class ExportsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<ExportDetail>;
  list(
    params?: ExportListParams,
    options?: CallOptions,
  ): Promise<{
    Exports: ExportItem[];
    Total: number;
  }>;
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
  text?: string;
  media?: string;
}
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
  folderId?: string;
  q?: string;
  _page?: number;
  _count?: number;
  orderBy?: 'created' | 'name';
  orderDir?: 'asc' | 'desc';
}
export declare class FoldersResource extends BaseResource {
  list(params?: FolderListParams, options?: CallOptions): Promise<PaginatedApiResponse<Folder>>;
  listAll(
    params?: Omit<FolderListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Folder, void, undefined>;
  get(id: string, options?: CallOptions): Promise<Folder>;
  create(params: CreateFolderParams, options?: CallOptions): Promise<Folder>;
  rename(id: string, name: string, options?: CallOptions): Promise<Folder>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
interface FollowerDataPoint {
  Followers: number;
  FollowersAdded: number;
  HistoryDate: string;
}
interface FollowersParams {
  fromDate?: string;
  toDate?: string;
}
export declare class FollowersResource extends BaseResource {
  get(
    credentialId: string,
    params?: FollowersParams,
    options?: CallOptions,
  ): Promise<FollowerDataPoint[]>;
}
interface HttpClientConfig {
  baseUrl: string;
  accountId: string;
  apiKey: string;
  timeout: number;
  maxRetries: number;
  maxRateLimitWaitMs?: number;
  retryWritesOnServerError?: boolean;
  fetch?: typeof globalThis.fetch;
  onRequest?: (info: OktopostRequestInfo) => void;
  onResponse?: (info: OktopostResponseInfo) => void;
}
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';
export declare class InboxNamespace {
  readonly comments: CommentsResource;
  readonly conversations: ConversationsResource;
  readonly conversationTags: ConversationTagsResource;
  readonly cannedResponses: CannedResponsesResource;
  constructor(httpClient: BaseHttpClient);
}
interface Integration extends Omit<IntegrationListItem, 'Status'> {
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
interface IntegrationListItem {
  Id: string;
  Created: string;
  Modified: string;
  Status: Exclude<IntegrationStatus, 'deleted'>;
  State: IntegrationState;
  AccountId: string;
  Type: IntegrationType;
  Version: number;
  CnameId: string | null;
  SettingsData: Record<string, unknown>;
  AuthData?: Record<string, unknown>;
}
interface IntegrationListParams {
  type?: IntegrationType;
  _page?: number;
  _count?: 25 | 50 | 100;
  _order?: 'created' | 'created,0' | 'created,1';
}
type IntegrationSettings = Record<
  string,
  string | number | string[] | Array<Record<string, string | number | string[]>>
>;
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
  | 'marketo';
export declare class IntegrationsResource extends BaseResource {
  list(
    params?: IntegrationListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<IntegrationListItem>>;
  listAll(
    params?: Omit<IntegrationListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<IntegrationListItem, void, undefined>;
  get(
    id: string,
    params?: {
      withAssets?: 0 | 1;
    },
    options?: CallOptions,
  ): Promise<Integration>;
  create(params: CreateIntegrationParams, options?: CallOptions): Promise<Integration>;
  update(id: string, params: UpdateIntegrationParams, options?: CallOptions): Promise<Integration>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
  executeAction(
    id: string,
    actionName: string,
    payload?: Record<string, unknown>,
    options?: CallOptions,
  ): Promise<IntegrationActionResult>;
}
interface InviteAdvocateBase {
  boardId: string;
  role?: string;
  message?: string;
}
type InviteAdvocateParams = NewInviteAdvocateParams | ReInviteAdvocateParams;
interface InviteAdvocatesResponse extends BaseApiResponse {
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
export declare class LeadActivitiesResource extends BaseResource {
  list(params?: LeadActivityListParams, options?: CallOptions): Promise<LeadActivityListResponse>;
  listAll(
    params?: Omit<LeadActivityListParams, '_count' | 'next'>,
    options?: CallOptions,
  ): AsyncGenerator<LeadActivity, void, undefined>;
  delete(id: string, leadId: string, options?: CallOptions): Promise<BaseApiResponse>;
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
  leadId?: string;
  _count?: number;
  next?: string;
}
interface LeadActivityListResponse extends BaseApiResponse {
  Items: LeadActivity[];
  Next?: string;
}
export declare class LeadLinksResource extends BaseResource {
  replace(params: ReplaceLeadLinkParams, options?: CallOptions): Promise<BaseApiResponse>;
}
interface LeadListParams {
  search?: string;
  _page?: number;
  _count?: number;
  all_leads?: boolean;
}
interface LeadProfile {
  Network: string;
  Url: string | null;
}
interface LeadRemoteLink {
  IntegrationID: string | null;
  RemoteIdentifier: string | null;
  LinkedLeadId: string;
  IntegrationType: string;
}
export declare class LeadsNamespace {
  readonly leads: LeadsResource;
  readonly activities: LeadActivitiesResource;
  readonly links: LeadLinksResource;
  constructor(httpClient: BaseHttpClient);
}
export declare class LeadsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Lead>;
  list(params?: LeadListParams, options?: CallOptions): Promise<PaginatedApiResponse<Lead>>;
  listAll(
    params?: Omit<LeadListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Lead, void, undefined>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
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
  _order?: 'created' | 'created,0' | 'created,1';
  hash?: string;
  credentialIds?: string;
  ids?: string;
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
export declare class LinksResource extends BaseResource {
  getByHash(hash: string, options?: CallOptions): Promise<Link>;
  list(params?: LinkListParams, options?: CallOptions): Promise<PaginatedApiResponse<LinkListItem>>;
  listAll(
    params?: Omit<LinkListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<LinkListItem, void, undefined>;
  update(id: string, params: UpdateLinkParams, options?: CallOptions): Promise<LinkRecord>;
}
interface MeResponse extends BaseApiResponse {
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
  _count?: 10 | 12 | 25 | 30 | 50 | 100;
  q?: string;
  type?: MediaType;
  folderId?: string;
}
export declare class MediaNamespace {
  readonly media: MediaResource;
  readonly uploads: UploadsResource;
  readonly folders: FoldersResource;
  constructor(httpClient: BaseHttpClient);
}
export declare class MediaResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<MediaItem>;
  list(
    params?: MediaListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<MediaListItem>>;
  listAll(
    params?: Omit<MediaListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<MediaListItem, void, undefined>;
  create(params: CreateMediaParams, options?: CallOptions): Promise<MediaItem>;
  update(id: string, params: UpdateMediaParams, options?: CallOptions): Promise<MediaItem>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
type MediaType = 'Image' | 'Video' | 'ImageUrl' | 'PDF' | 'Audio';
interface Message extends MessageListItem {
  IsNative: boolean;
  Media: MessageMedia[];
}
type MessageListAllParams = MessageListFilter & {
  withTags?: 0 | 1;
  _order?: MessageOrder;
};
type MessageListFilter =
  | {
      campaignId: string;
      ids?: string;
    }
  | {
      campaignId?: string;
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
  Network: Network;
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
  IsAppMessage: number;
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
    withTags?: 0 | 1;
    _order?: MessageOrder;
  };
type MessageMedia = Omit<MediaItem, 'VideoPreview'>;
type MessageOrder =
  | `${'m.date' | 'm.network'}${'' | ',0' | ',1'}`
  | `${'m.date' | 'm.network'}${'' | ',0' | ',1'}|${'m.date' | 'm.network'}${'' | ',0' | ',1'}`
  | `${'m.date' | 'm.network'}${'' | ',0' | ',1'}|${'m.date' | 'm.network'}${'' | ',0' | ',1'}|${'m.date' | 'm.network'}${'' | ',0' | ',1'}`;
export declare class MessagesResource extends BaseResource {
  get(
    id: string,
    params?: {
      withTags?: 0 | 1;
    },
    options?: CallOptions,
  ): Promise<Message>;
  list(
    params: MessageListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<MessageListItem>>;
  listAll(
    params: MessageListAllParams,
    options?: CallOptions,
  ): AsyncGenerator<MessageListItem, void, undefined>;
  create(params: CreateMessageParams, options?: CallOptions): Promise<Message>;
  update(id: string, params: UpdateMessageParams, options?: CallOptions): Promise<Message>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
type Network =
  | 'Twitter'
  | 'LinkedIn'
  | 'Facebook'
  | 'Instagram'
  | 'YouTube'
  | 'Youtube'
  | 'WeChat'
  | 'Xing'
  | 'TikTok'
  | 'Threads'
  | 'Bluesky'
  | 'WhatsApp';
interface NewBulkInviteAdvocateEntry {
  email: string;
  firstName: string;
  lastName: string;
  role?: string;
  customFields?: Record<string, string>;
  userId?: never;
}
interface NewInviteAdvocateParams extends InviteAdvocateBase {
  email: string;
  firstName: string;
  lastName: string;
  customFields?: Record<string, string>;
  userId?: never;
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
export declare class NotificationsResource extends BaseResource {
  get(options?: CallOptions): Promise<NotificationSettings>;
  update(params: UpdateNotificationParams, options?: CallOptions): Promise<NotificationSettings>;
}
export declare class Oktopost {
  private readonly httpClient;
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
  static fromResponse(
    statusCode: number,
    data: {
      Result?: boolean;
      Errors?: OktopostApiErrors;
      Codes?: OktopostApiCodes;
      Error?: string;
    },
  ): OktopostApiError;
}
interface OktopostApiErrorOptions extends OktopostErrorOptions {
  errors?: OktopostApiErrors;
  codes?: OktopostApiCodes;
  messages?: string[];
}
type OktopostApiErrors = Record<string, string | string[] | Record<string, string>> | string[];
declare class OktopostAuthError extends OktopostApiError {
  constructor(message?: string, options?: OktopostApiErrorOptions);
}
interface OktopostConfig {
  accountId: string;
  apiKey: string;
  region?: 'us' | 'eu';
  baseUrl?: string;
  timeout?: number;
  maxRetries?: number;
  maxRateLimitWaitMs?: number;
  retryWritesOnServerError?: boolean;
  fetch?: typeof globalThis.fetch;
  onRequest?: (info: OktopostRequestInfo) => void;
  onResponse?: (info: OktopostResponseInfo) => void;
}
declare class OktopostConfigError extends OktopostError {
  constructor(message: string);
}
declare class OktopostConnectionError extends OktopostError {
  readonly code?: string;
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
  requestId?: string;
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
  static fromResponse(
    statusCode: number,
    data?: {
      Errors?: OktopostApiErrors;
      Codes?: OktopostApiCodes;
    },
    retryAfterHeader?: string | null,
    bodyText?: string,
  ): OktopostRateLimitError;
}
interface OktopostRateLimitErrorOptions extends OktopostApiErrorOptions {
  statusCode?: number;
  limit?: OktopostRateLimitKind;
  retryAfter?: number;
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
interface PaginatedApiResponse<T> extends BaseApiResponse {
  Items: T[];
  Total: number;
}
interface PaginationParams {
  _page?: number;
  _count?: 25 | 50 | 100;
  _order?: string;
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
  UpdateStatus: number;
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
export declare class PostAnalyticsResource extends BaseResource {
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
  stats?: 0 | 1;
  postlogs?: 0 | 1;
}
interface PostListParams extends Omit<PaginationParams, '_count' | '_order'> {
  _count?: number;
  _order?: PostOrder;
  campaignId?: string;
  messageId?: string;
  status?: PostStatus;
  createdBy?: string;
  source?: Exclude<PostSource, 'Embedded' | 'Native'>;
  before?: string;
  after?: string;
  withPostlogs?: boolean | 0 | 1;
  withMessages?: boolean | 0 | 1;
  withCampaigns?: boolean | 0 | 1;
  withTags?: boolean | 0 | 1;
}
export declare class PostLogResource extends BaseResource {
  listByPost(postId: string, options?: CallOptions): Promise<Postlog[]>;
  get(id: string, params?: PostlogGetParams, options?: CallOptions): Promise<Postlog>;
}
type PostOrder =
  | `${'created' | 'modified' | 'startDateTime'}${'' | ',0' | ',1'}`
  | `${'created' | 'modified' | 'startDateTime'}${'' | ',0' | ',1'}|${'created' | 'modified' | 'startDateTime'}${'' | ',0' | ',1'}`
  | `${'created' | 'modified' | 'startDateTime'}${'' | ',0' | ',1'}|${'created' | 'modified' | 'startDateTime'}${'' | ',0' | ',1'}|${'created' | 'modified' | 'startDateTime'}${'' | ',0' | ',1'}`;
type PostSource = 'UI' | 'API' | 'Autoposter' | 'Bookmarklet' | 'Board' | 'Embedded' | 'Native';
interface PostStats {
  LinkClicks: number;
  Conversions: number;
  Comments: number;
  Likes: number;
  Shares: number;
  ImpressionsAdded: number;
}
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
  stats?: 0 | 1;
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
export declare class PostsResource extends BaseResource {
  get(id: string, params?: PostGetParams, options?: CallOptions): Promise<Post>;
  list(params?: PostListParams, options?: CallOptions): Promise<PaginatedApiResponse<Post>>;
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
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
export declare class PublishingNamespace {
  readonly campaigns: CampaignsResource;
  readonly messages: MessagesResource;
  readonly posts: PostsResource;
  readonly postLog: PostLogResource;
  readonly media: MediaResource;
  readonly uploads: UploadsResource;
  readonly calendar: CalendarResource;
  readonly tags: TagsResource;
  readonly links: LinksResource;
  constructor(
    httpClient: BaseHttpClient,
    injected?: {
      media?: MediaResource;
      uploads?: UploadsResource;
    },
  );
}
interface ReBulkInviteAdvocateEntry {
  userId: string;
  email?: never;
  firstName?: never;
  lastName?: never;
  role?: never;
  customFields?: never;
}
interface ReInviteAdvocateParams extends InviteAdvocateBase {
  userId: string;
  email?: never;
  firstName?: never;
  lastName?: never;
  customFields?: never;
}
interface RemoveBoardMessageParams {
  boardId: string;
  messageId: string;
}
interface RemoveTeamEntitiesParams {
  teamIds: string;
}
interface ReplaceLeadLinkParams {
  integrationId: string;
  linkedRecordId: string;
  newLinkedRecordId: string;
}
interface ReplyConversationParams {
  message: string;
  credential_id?: string;
  parent_comment_id?: string;
  media?: unknown[];
}
interface RequestOptions extends CallOptions {
  query?: object | undefined;
  body?: object | undefined;
}
export declare const SDK_VERSION: string;
type SingleApiResponse<K extends string, T> = BaseApiResponse & {
  [P in K]: T;
};
interface SocialProfile {
  Id: string;
  Created: string;
  Name: string;
  DisplayName: string;
  Status: 'valid' | 'invalid' | 'deleted';
  Network: string;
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
  network?: string;
  includeInvalid?: 0 | 1;
  includeIsAdvocateAttached?: 0 | 1;
  _page?: number;
  _count?: 25 | 50 | 100;
  _order?: 'created' | 'created,0' | 'created,1';
}
export declare class SocialProfilesResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<SocialProfile>;
  list(
    params?: SocialProfileListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<SocialProfile>>;
  listAll(
    params?: Omit<SocialProfileListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<SocialProfile, void, undefined>;
  update(
    id: string,
    params: UpdateSocialProfileParams,
    options?: CallOptions,
  ): Promise<SocialProfile>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
  listTargetingPresets(
    id: string,
    params?: TargetingPresetListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<TargetingPreset>>;
  listAllTargetingPresets(
    id: string,
    options?: CallOptions,
  ): AsyncGenerator<TargetingPreset, void, undefined>;
}
export declare class StoriesResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Story>;
  list(params?: StoryListParams, options?: CallOptions): Promise<PaginatedApiResponse<Story>>;
  listAll(
    params?: Omit<StoryListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Story, void, undefined>;
  create(params: CreateStoryParams, options?: CallOptions): Promise<Story>;
  update(id: string, params: UpdateStoryParams, options?: CallOptions): Promise<Story>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
interface Story {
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
interface StoryListParams {
  boardId?: string;
  status?: 'draft' | 'scheduled' | 'published' | 'expired';
  approveStatus?: 'pending' | 'rejected' | 'approved';
  createdBy?: string | string[];
  topicIds?: string | string[];
  tagIds?: string;
  isFeatured?: boolean;
  isRepost?: boolean;
  q?: string;
  _page?: number;
  _count?: number;
  _order?: `${'created' | 'publishDate' | 'expirationDate' | 'shareCount' | 'isFeatured'}${'' | ',0' | ',1'}`;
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
  LinkTitle: string;
  LinkUrl: string;
  Description: string;
  ImageUrl: string;
  VideoPreview: string;
  VideoTitle: string;
  VideoSubtitle: string;
  Media: unknown[];
}
interface Stream {
  Id: string;
  Created: string;
  Name: string;
  Network: string;
  Type: string;
  StreamTabId: string;
  CredentialId: string;
  Position: number;
}
interface StreamListParams {
  streamTabId?: string;
  _page?: number;
  _count?: number;
  _order?: `${'position' | 'created'}${'' | ',0' | ',1'}`;
}
interface StreamTab {
  Id: string;
  Name: string;
  Status: string;
  Created: string;
}
interface StreamTabListParams {
  _page?: number;
  _count?: number;
  _order?: `${'name' | 'created'}${'' | ',0' | ',1'}`;
}
export declare class StreamTabsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<StreamTab>;
  list(
    params?: StreamTabListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<StreamTab>>;
  listAll(
    params?: Omit<StreamTabListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<StreamTab, void, undefined>;
  create(params: CreateStreamTabParams, options?: CallOptions): Promise<StreamTab>;
  update(id: string, params: UpdateStreamTabParams, options?: CallOptions): Promise<StreamTab>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
type StreamType = 'keyword' | 'mention' | 'feed' | 'favorite' | 'home' | 'page' | 'tags';
export declare class StreamsNamespace {
  readonly tabs: StreamTabsResource;
  readonly streams: StreamsResource;
  constructor(httpClient: BaseHttpClient);
}
export declare class StreamsResource extends BaseResource {
  list(params?: StreamListParams, options?: CallOptions): Promise<PaginatedApiResponse<Stream>>;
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
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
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
  _count?: number;
  _order?: TagOrder;
}
type TagOrder =
  | `${'id' | 'tag' | 'created' | 'lastUsed'}${'' | ',0' | ',1'}`
  | `${'id' | 'tag' | 'created' | 'lastUsed'}${'' | ',0' | ',1'}|${'id' | 'tag' | 'created' | 'lastUsed'}${'' | ',0' | ',1'}`
  | `${'id' | 'tag' | 'created' | 'lastUsed'}${'' | ',0' | ',1'}|${'id' | 'tag' | 'created' | 'lastUsed'}${'' | ',0' | ',1'}|${'id' | 'tag' | 'created' | 'lastUsed'}${'' | ',0' | ',1'}`;
export declare class TagsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Tag>;
  list(params?: TagListParams, options?: CallOptions): Promise<PaginatedApiResponse<Tag>>;
  listAll(
    params?: Omit<TagListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Tag, void, undefined>;
  create(params: CreateTagParams, options?: CallOptions): Promise<Tag>;
  update(id: string, params: UpdateTagParams, options?: CallOptions): Promise<Tag>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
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
  _page?: number;
  _count?: number;
}
interface Team {
  Id: string;
  Created: string;
  Modified: string;
  Name: string;
}
export declare class TeamEntitiesResource extends BaseResource {
  list(entityId: string, options?: CallOptions): Promise<Team[]>;
  add(
    entityId: string,
    params: AddTeamEntitiesParams,
    options?: CallOptions,
  ): Promise<BaseApiResponse>;
  remove(
    entityId: string,
    params: RemoveTeamEntitiesParams,
    options?: CallOptions,
  ): Promise<BaseApiResponse>;
}
export declare class TeamsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Team>;
  list(options?: CallOptions): Promise<PaginatedApiResponse<Team>>;
  listAll(options?: CallOptions): AsyncGenerator<Team, void, undefined>;
  create(params: CreateTeamParams, options?: CallOptions): Promise<Team>;
  update(id: string, params: UpdateTeamParams, options?: CallOptions): Promise<Team>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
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
  q?: string;
  boardId?: string;
  _page?: number;
  _count?: number;
  _order?: `${'id' | 'name' | 'used' | 'subscribers' | 'lastUsed' | 'created'}${'' | ',0' | ',1'}`;
}
export declare class TopicsResource extends BaseResource {
  list(params?: TopicListParams, options?: CallOptions): Promise<PaginatedApiResponse<Topic>>;
  listAll(
    params?: Omit<TopicListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Topic, void, undefined>;
  create(params: CreateTopicParams, options?: CallOptions): Promise<BoardTopic | null>;
  update(id: string, params: UpdateTopicParams, options?: CallOptions): Promise<BoardTopic>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
type UpdateAdvocateParams = AdvocateChanges & {
  boardId: string;
};
interface UpdateCampaignParams {
  name?: string;
  url?: string;
  status?: 'active' | 'paused' | 'archived';
  tagIds?: string;
}
interface UpdateCnameParams {
  cname: string;
}
interface UpdateConversationTagParams {
  tag: string;
}
interface UpdateCustomCalendarEventParams {
  id: string;
  title?: string;
  description?: string;
  startDate?: number;
  endDate?: number;
  campaignIds?: string[];
}
interface UpdateIntegrationParams {
  cnameId?: string;
  state?: IntegrationState;
  settings?: IntegrationSettings;
}
interface UpdateLinkParams {
  longUrl: string;
}
interface UpdateMediaParams {
  folderId: string;
}
interface UpdateMessageParams {
  message?: string;
  linkUrl?: string;
  linkTitle?: string;
  description?: string;
  imageUrl?: string;
  media?: string;
  title?: string;
  tagIds?: string;
  tags?: string[];
}
interface UpdateNotificationParams {
  EmailDaily?: 0 | 1;
  EmailWeekly?: 0 | 1;
  EmailCampaignComplete?: 0 | 1;
  EmailPostFailed?: 0 | 1;
  EmailFirstCommentPublishingFailed?: 0 | 1;
  EmailNoteMention?: 0 | 1;
  EmailSocialListeningWeekly?: 0 | 1;
  EmailApprovalStepItemAdded?: 0 | 1;
  EmailApprovalItemRejected?: 0 | 1;
  EmailApprovalItemApproved?: 0 | 1;
  EmailApprovalItemRemoved?: 0 | 1;
  EmailApprovalItemDeleted?: 0 | 1;
  EmailPostExpired?: 0 | 1;
  EmailExpiredPostRemoved?: 0 | 1;
  EmailPostExpirationReminder?: 0 | 1;
  EmailStepApproversListChanged?: 0 | 1;
  EmailOnNewAssignment?: 0 | 1;
  EmailOnAssignmentUpdated?: 0 | 1;
  EmailOnNoteAdded?: 0 | 1;
  EmailOnNoteMention?: 0 | 1;
  EmailOnStatusChange?: 0 | 1;
  SendDailyEmailReport?: 0 | 1;
}
interface UpdatePostParams {
  messageId?: string;
  credentialIds?: string;
  startDateTime?: number;
  status?: 'pending' | 'inqueue' | 'draft' | 'inqueue-draft';
  targetingPresetId?: string;
  firstComment?: FirstCommentInput | null;
}
interface UpdateSocialProfileParams {
  displayName?: string;
  nativePostsEnabled?: 0 | 1;
}
interface UpdateStoryParams {
  boardId?: string;
  title?: string;
  description?: string;
  campaignId?: string;
  mediaIds?: string;
  link?: string;
  messageIds?: string;
  topicIds?: string;
  tagIds?: string;
  tags?: string[];
  publishDatetime?: number;
  expirationDatetime?: number;
  isDraft?: boolean;
  isFeatured?: boolean;
  workflowId?: string;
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
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  timezone?: string;
  language?: UserLanguage;
}
interface UpdateWebhookConfigParams {
  event?: string;
  name?: string;
  url?: string;
  description?: string;
  isEnabled?: 0 | 1;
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
  _count?: number;
  status?: UploadStatus;
  source?: string;
}
type UploadStatus = 'pending' | 'failed' | 'complete';
export declare class UploadsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<Upload>;
  list(params?: UploadListParams, options?: CallOptions): Promise<PaginatedApiResponse<Upload>>;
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
  PictureUrl: string;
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
  q?: string;
  _order?: UserOrder;
}
type UserOrder =
  | `${'name' | 'email'}${'' | ',0' | ',1'}`
  | `${'name' | 'email'}${'' | ',0' | ',1'}|${'name' | 'email'}${'' | ',0' | ',1'}`
  | `${'name' | 'email'}${'' | ',0' | ',1'}|${'name' | 'email'}${'' | ',0' | ',1'}|${'name' | 'email'}${'' | ',0' | ',1'}`;
type UserRole = 'admin' | 'publisher' | 'contributor' | 'read';
export declare class UsersResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<User>;
  list(params?: UserListParams, options?: CallOptions): Promise<PaginatedApiResponse<UserListItem>>;
  listAll(
    params?: Omit<UserListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<UserListItem, void, undefined>;
  create(params: CreateUserParams, options?: CallOptions): Promise<User>;
  update(id: string, params: UpdateUserParams, options?: CallOptions): Promise<User>;
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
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
  event?: string;
  name?: string;
  url?: string;
  _order?: WebhookOrder;
  _page?: number;
  _count?: 20 | 25 | 50 | 100;
}
export declare class WebhookConfigsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<WebhookConfig>;
  list(
    params?: WebhookConfigListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<WebhookConfigListItem>>;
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
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
interface WebhookEventSample {
  Event: string;
  Sample: Record<string, unknown> | Array<Record<string, unknown>>;
}
export declare class WebhookEventsResource extends BaseResource {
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
  _page?: number;
  _count?: 20 | 25 | 50 | 100;
  _order?: WebhookLogOrder;
}
type WebhookLogOrder =
  | `${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}`
  | `${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}|${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}`
  | `${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}|${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}|${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}`;
export declare class WebhookLogResource extends BaseResource {
  list(
    webhookId: string,
    params?: WebhookLogListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<WebhookLogEntry>>;
  listAll(
    webhookId: string,
    params?: Omit<WebhookLogListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<WebhookLogEntry, void, undefined>;
}
type WebhookOrder =
  | `${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}`
  | `${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}|${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}`
  | `${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}|${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}|${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}`;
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
interface WorkflowGetParams {
  withSteps?: 0 | 1;
}
type WorkflowItem = {
  Id: string;
  CreatedBy: string;
  Status: string;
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
  Created: string;
  Name: string;
  Email: string;
}
interface WorkflowItemListParams {
  _page?: number;
  _count?: number;
  stepId?: string;
  workflowId?: string;
  withHistory?: 0 | 1;
  withAuthors?: 0 | 1;
  withSteps?: 0 | 1;
}
interface WorkflowItemListResponse {
  Items: WorkflowItem[];
  Total: number;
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
interface WorkflowItemNoteListResponse extends BaseApiResponse {
  Authors: Record<string, WorkflowNoteAuthor>;
  Notes: WorkflowItemNote[];
}
export declare class WorkflowItemNotesResource extends BaseResource {
  list(itemId: string, options?: CallOptions): Promise<WorkflowItemNoteListResponse>;
  create(itemId: string, note: string, options?: CallOptions): Promise<WorkflowItemNote>;
}
export declare class WorkflowItemsResource extends BaseResource {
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
  delete(id: string, options?: CallOptions): Promise<BaseApiResponse>;
}
interface WorkflowListParams {
  withSteps?: 0 | 1;
}
interface WorkflowNoteAuthor {
  Id: string;
  Name: string;
  Email: string;
  LastLogin: string;
}
interface WorkflowStep {
  Id: string;
  Created: string;
  WorkflowId: string;
  Name: string;
  MustBeApprovedByEveryone: boolean;
  Approvers: WorkflowApprover[];
}
interface WorkflowStepListParams {
  workflowId?: string;
}
export declare class WorkflowStepsResource extends BaseResource {
  get(id: string, options?: CallOptions): Promise<WorkflowStep>;
  list(params?: WorkflowStepListParams, options?: CallOptions): Promise<WorkflowStep[]>;
}
export declare class WorkflowsResource extends BaseResource {
  get(id: string, params?: WorkflowGetParams, options?: CallOptions): Promise<Workflow>;
  list(params?: WorkflowListParams, options?: CallOptions): Promise<Workflow[]>;
}
export declare function collectAll<T>(iterable: AsyncIterable<T>): Promise<T[]>;
export {
  type AddBoardMessageParams,
  type AddTeamEntitiesParams,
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
  type ApproveRejectParams,
  type AssignConversationParams,
  type BaseApiResponse,
  type Board,
  type BoardConfig,
  type BoardCustomField,
  type BoardTopic,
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
  type CalendarFilters,
  type CalendarFirstComment,
  type CalendarMedia,
  type CalendarMessage,
  type CalendarParams,
  type CalendarPost,
  type CalendarPostlog,
  type CalendarResponse,
  type CallOptions,
  type Campaign,
  type CampaignGetParams,
  type CampaignListItem,
  type CampaignListParams,
  type CampaignOrder,
  type CampaignStatus,
  type CannedResponse,
  type CannedResponseAuthor,
  type CannedResponseListParams,
  type CannedResponseVisibility,
  type ChangePostCampaignParams,
  type Click,
  type ClickListParams,
  type ClickOrder,
  type Cname,
  type CnameListParams,
  type Comment,
  type CommentListParams,
  type CommentsByPostlogParams,
  type Conversation,
  type ConversationAssignment,
  type ConversationItemType,
  type ConversationListParams,
  type ConversationListResponse,
  type ConversationNote,
  type ConversationStatus,
  type ConversationTag,
  type ConversationTagListParams,
  type ConversationTagOrder,
  type ConversationTagPageSize,
  type ConversationTagRef,
  type ConversationTimeline,
  type ConversationTimelineContent,
  type ConversationTimelineEntry,
  type ConversationTimelineEvent,
  type ConversationTimelineParams,
  type ConversionTag,
  type ConversionTagListParams,
  type ConversionTagOrder,
  type CreateCampaignParams,
  type CreateCannedResponseParams,
  type CreateCnameParams,
  type CreateCustomCalendarEventParams,
  type CreateFolderParams,
  type CreateIntegrationParams,
  type CreateMediaParams,
  type CreateMessageParams,
  type CreatePostParams,
  type CreateSalesforceCaseParams,
  type CreateStoryParams,
  type CreateStreamParams,
  type CreateStreamTabParams,
  type CreateTagParams,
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
  type ExportDestination,
  type ExportDetail,
  type ExportItem,
  type ExportListParams,
  type ExportOrder,
  type Folder,
  type FolderListParams,
  type FollowerDataPoint,
  type FollowersParams,
  type HttpClientConfig,
  type HttpMethod,
  type Integration,
  type IntegrationActionResult,
  type IntegrationAssets,
  type IntegrationListItem,
  type IntegrationListParams,
  type IntegrationSettings,
  type IntegrationState,
  type IntegrationStatus,
  type IntegrationType,
  type InviteAdvocateParams,
  type InviteAdvocatesResponse,
  type InvitedAdvocateUser,
  type Lead,
  type LeadActivity,
  type LeadActivityListParams,
  type LeadActivityListResponse,
  type LeadListParams,
  type LeadProfile,
  type LeadRemoteLink,
  type Link,
  type LinkListItem,
  type LinkListParams,
  type LinkRecord,
  type MeResponse,
  type MediaItem,
  type MediaListItem,
  type MediaListParams,
  type MediaType,
  type Message,
  type MessageListAllParams,
  type MessageListFilter,
  type MessageListItem,
  type MessageListParams,
  type MessageMedia,
  type MessageOrder,
  type Network,
  type NotificationSettings,
  OktopostAbortError,
  type OktopostApiCodes,
  OktopostApiError,
  type OktopostApiErrorOptions,
  type OktopostApiErrors,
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
  type PaginatedApiResponse,
  type PaginationParams,
  type Post,
  type PostAnalyticsStats,
  type PostGetParams,
  type PostListParams,
  type PostOrder,
  type PostSource,
  type PostStats,
  type PostStatus,
  type Postlog,
  type PostlogGetParams,
  type PostlogStats,
  type RemoveBoardMessageParams,
  type RemoveTeamEntitiesParams,
  type ReplaceLeadLinkParams,
  type ReplyConversationParams,
  type RequestOptions,
  type SingleApiResponse,
  type SocialProfile,
  type SocialProfileListParams,
  type Story,
  type StoryListParams,
  type StoryMessage,
  type Stream,
  type StreamListParams,
  type StreamTab,
  type StreamTabListParams,
  type StreamType,
  type Tag,
  type TagListParams,
  type TagOrder,
  type TargetingPreset,
  type TargetingPresetListParams,
  type Team,
  type Topic,
  type TopicListParams,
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
  type User,
  type UserLanguage,
  type UserListItem,
  type UserListParams,
  type UserOrder,
  type UserRole,
  type VideoValidation,
  type WebhookConfig,
  type WebhookConfigListItem,
  type WebhookConfigListParams,
  type WebhookEventSample,
  type WebhookLogEntry,
  type WebhookLogListParams,
  type WebhookLogOrder,
  type WebhookOrder,
  type Workflow,
  type WorkflowApprovalAction,
  type WorkflowApprover,
  type WorkflowGetParams,
  type WorkflowItem,
  type WorkflowItemAuthor,
  type WorkflowItemListParams,
  type WorkflowItemListResponse,
  type WorkflowItemNote,
  type WorkflowItemNoteListResponse,
  type WorkflowListParams,
  type WorkflowNoteAuthor,
  type WorkflowStep,
  type WorkflowStepListParams,
};

export declare class AccountNamespace {
  readonly users: UsersResource;
  readonly teams: TeamsResource;
  readonly teamEntities: TeamEntitiesResource;
  readonly socialProfiles: SocialProfilesResource;
  readonly cnames: CnamesResource;
  readonly conversionTags: ConversionTagsResource;
  readonly notifications: NotificationsResource;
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
  Profiles: AdvocateProfile[];
  BoardIds: string[];
  Topics?: string[];
  LatestShares?: AdvocateShare[];
}
interface AdvocateCustomField {
  FieldId: string;
  FieldName: string;
  Option: Record<string, unknown>;
}
interface AdvocateGetParams {
  boardId?: string;
}
interface AdvocateListItem {
  Email: string;
  Id: string;
  LastBoardLogin: string;
  Name: string;
  PictureUrl: string | null;
  LastSeen?: string;
  Shares?: number;
  RoleId?: string;
  Role?: string;
  CustomFields?: AdvocateCustomField[];
  Leaderboards?: unknown[];
}
interface AdvocateListParams extends PaginationParams {
  email?: string;
  boardId?: string;
  lastSeen?: number;
  notSeen?: number;
  neverSeen?: boolean;
}
interface AdvocateProfile {
  Id: string;
  Created: string;
  Name: string;
  Status: string;
  Network: string;
  ImageLink: string;
  NetworkUsername: string;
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
export declare class AdvocatesResource extends BaseResource {
  get(id: string, params?: AdvocateGetParams): Promise<Advocate>;
  list(params?: AdvocateListParams): Promise<PaginatedApiResponse<AdvocateListItem>>;
  listAll(
    params?: Omit<AdvocateListParams, '_page' | '_count'>,
  ): AsyncGenerator<AdvocateListItem, void, undefined>;
  invite(params: InviteAdvocateParams): Promise<InviteAdvocatesResponse>;
  bulkInvite(params: BulkInviteAdvocatesParams): Promise<BulkInviteAdvocatesResponse>;
  delete(id: string, boardId: string): Promise<BaseApiResponse>;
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
  get<T>(path: string, query?: object): Promise<T>;
  post<T>(path: string, body?: object): Promise<T>;
  put<T>(path: string, query?: object): Promise<T>;
  delete<T>(path: string, query?: object): Promise<T>;
  request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>;
  private handleResponse;
  private timeoutError;
  private buildUrl;
  private encodeFormBody;
  private appendEncoded;
}
export declare abstract class BaseResource {
  protected readonly httpClient: BaseHttpClient;
  constructor(httpClient: BaseHttpClient);
  protected autoPaginate<T>(
    path: string,
    params?: object,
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
}
interface BoardConfig {
  Color: string;
  DefaultExpiration: string;
  IconId: string;
  IsAllowSuggestionsEnabled: boolean;
  IsLeaderboardEnabled: boolean;
  LogoId: string;
  LogoPosition: string;
  NotificationsDay: string | null;
  NotificationsEnabled: boolean;
  NotificationsTimeUTC: string;
  PostAddress: string;
  SignUpDomains: boolean;
  SignUpEnabled: boolean;
  Slug: string;
  Terms: string;
}
export declare class BoardMessagesResource extends BaseResource {
  add(params: AddBoardMessageParams): Promise<BaseApiResponse>;
  remove(params: RemoveBoardMessageParams): Promise<BaseApiResponse>;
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
  get(id: string): Promise<Board>;
  list(): Promise<PaginatedApiResponse<Board>>;
  listAll(): AsyncGenerator<Board, void, undefined>;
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
interface CalendarCampaign {
  Color: string;
  Id: string;
  Name: string;
  Status: string;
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
  list(params?: CustomCalendarEventListParams): Promise<PaginatedApiResponse<CustomCalendarEvent>>;
  get(id: string): Promise<CustomCalendarEvent>;
  create(params: CreateCustomCalendarEventParams): Promise<CustomCalendarEvent>;
  update(params: UpdateCustomCalendarEventParams): Promise<CustomCalendarEvent>;
  delete(id: string): Promise<BaseApiResponse>;
}
interface CalendarFilters {
  campaigns?: string[];
  credentials?: string[];
  messages?: string[];
  networks?: string[];
  postSources?: string[];
  statuses?: string[];
  users?: string[];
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
}
export declare class CalendarResource extends BaseResource {
  readonly customEvents: CalendarCustomEventsResource;
  constructor(httpClient: BaseHttpClient);
  get(params: CalendarParams): Promise<CalendarResponse>;
}
interface CalendarResponse {
  Result: boolean;
  Campaigns: Record<string, CalendarCampaign>;
  Credentials: Record<string, CalendarCredential>;
  Media: unknown[];
  Messages: Record<string, CalendarMessage>;
  Posts: Record<string, CalendarPost>;
  CustomEvents: CustomCalendarEvent[];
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
  LastCommentFound: string;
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
  Tags?: string[];
}
interface CampaignGetParams {
  withTags?: 0 | 1;
}
interface CampaignListItem {
  Id: string;
  Name: string;
  TotalPosts: number;
  TotalPendingPosts: number;
  TotalDraftPosts: number;
  Clicks: number;
  Converts: number;
  Created: string;
  Status: CampaignStatus;
  Comments: number;
  PostsSent: number;
  Tags?: string[];
}
interface CampaignListParams extends PaginationParams {
  q?: string;
  status?: CampaignStatus;
  withTags?: 0 | 1;
}
type CampaignStatus = 'active' | 'paused' | 'archived' | 'complete';
export declare class CampaignsResource extends BaseResource {
  get(id: string, params?: CampaignGetParams): Promise<Campaign>;
  list(params?: CampaignListParams): Promise<PaginatedApiResponse<CampaignListItem>>;
  listAll(
    params?: Omit<CampaignListParams, '_page' | '_count'>,
  ): AsyncGenerator<CampaignListItem, void, undefined>;
  create(params: CreateCampaignParams): Promise<Campaign>;
  update(id: string, params: UpdateCampaignParams): Promise<Campaign>;
  delete(id: string): Promise<BaseApiResponse>;
}
interface CannedResponse {
  ID: string;
  Name: string;
  Content: string;
  Visibility: CannedResponseVisibility;
  Created: string;
  CreatedBy: CannedResponseAuthor;
}
interface CannedResponseAuthor {
  Id: string;
  Name: string;
  Email: string;
}
interface CannedResponseListParams extends PaginationParams {
  q?: string;
}
type CannedResponseVisibility = 'shared' | 'private';
export declare class CannedResponsesResource extends BaseResource {
  list(params?: CannedResponseListParams): Promise<PaginatedApiResponse<CannedResponse>>;
  listAll(
    params?: Omit<CannedResponseListParams, '_page' | '_count'>,
  ): AsyncGenerator<CannedResponse, void, undefined>;
  get(id: string): Promise<CannedResponse>;
  create(params: CreateCannedResponseParams): Promise<CannedResponse>;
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
  _count?: 25 | 50 | 100 | 200;
  _order?: string;
  convertsOnly?: 0 | 1;
  messageId?: string;
  leadId?: string;
  campaignId?: string;
  visitorId?: string;
  before?: string;
  after?: string;
}
export declare class ClicksResource extends BaseResource {
  list(params?: ClickListParams): Promise<PaginatedApiResponse<Click>>;
  listAll(
    params?: Omit<ClickListParams, '_page' | '_count'>,
  ): AsyncGenerator<Click, void, undefined>;
}
interface Cname {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  Name: string;
}
export declare class CnamesResource extends BaseResource {
  list(): Promise<PaginatedApiResponse<Cname>>;
  create(params: CreateCnameParams): Promise<Cname>;
  update(id: string, params: UpdateCnameParams): Promise<Cname>;
  delete(id: string): Promise<BaseApiResponse>;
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
  list(params?: CommentListParams): Promise<Comment[]>;
  listByPostlog(postlogId: string, params?: CommentsByPostlogParams): Promise<Comment[]>;
}
interface Conversation {
  Id: string;
  Created: string;
  Modified: string;
  Status: ConversationStatus;
  Network: string;
  ItemType: ConversationItemType;
  AssigneeId: string;
  ProfileName: string;
  Tags?: ConversationTagRef[];
}
interface ConversationAssignment {
  ItemId: string;
  AssigneeId: string;
}
type ConversationItemType = 'Conversation' | 'Post' | 'Mention' | 'Reply';
interface ConversationListParams {
  type?: string;
  status?: string;
  network?: string;
  assignee_id?: string;
  tag?: string;
  q?: string;
  _count?: number;
}
interface ConversationListResponse {
  Items: Conversation[];
  Total: number;
}
type ConversationStatus = 'open' | 'closed';
interface ConversationTag {
  Id: string;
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
  | `${'created' | 'tag'}${'' | ',0' | ',1'}|${'created' | 'tag'}${'' | ',0' | ',1'}`;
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
  Name: string;
}
export declare class ConversationTagsResource extends BaseResource {
  list(params?: ConversationTagListParams): Promise<PaginatedApiResponse<ConversationTag>>;
  listAll(
    params?: Omit<ConversationTagListParams, '_page' | '_count'>,
  ): AsyncGenerator<ConversationTag, void, undefined>;
  get(id: string): Promise<ConversationTag>;
  update(id: string, params: UpdateConversationTagParams): Promise<BaseApiResponse>;
  delete(id: string): Promise<BaseApiResponse>;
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
  list(params?: ConversationListParams): Promise<ConversationListResponse>;
  get(id: string): Promise<Conversation>;
  updateStatus(id: string, status: ConversationStatus): Promise<BaseApiResponse>;
  getTimeline(id: string, params?: ConversationTimelineParams): Promise<ConversationTimeline>;
  assign(id: string, params: AssignConversationParams): Promise<ConversationAssignment>;
  addNote(id: string, note: string): Promise<ConversationTimelineEntry>;
  updateTags(id: string, tags: string[]): Promise<ConversationTagRef[]>;
  reply(id: string, params: ReplyConversationParams): Promise<BaseApiResponse>;
  createSalesforceCase(id: string, params: CreateSalesforceCaseParams): Promise<BaseApiResponse>;
}
interface ConversionTag {
  Id: string;
  Tag: string;
  Value: string;
  Status: 'active' | 'inactive';
  Conversions: number;
}
export declare class ConversionTagsResource extends BaseResource {
  list(): Promise<PaginatedApiResponse<ConversionTag>>;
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
interface CreateMediaParams {
  resource: string;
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
  password: string;
  role: UserRole;
  timezone: string;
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
interface CustomCalendarEvent {
  ID: string;
  Created: string;
  Modified: string;
  AccountID: string;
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
}
interface CustomCalendarEventListParams extends PaginationParams {
  ids?: string[];
  campaignIds?: string[];
  after?: number;
  before?: number;
}
interface Dashboard {
  Id: string;
  Name: string;
  Description: string;
  Type: string;
  Visibility: DashboardVisibility;
  Widgets: DashboardWidget[];
  Teams: unknown[];
}
interface DashboardListItem {
  Id: string;
  Name: string;
  Description: string;
  Visibility: DashboardVisibility;
  CreatedBy: string;
  Created: string;
  IsFavorite: boolean;
  CreatorName: string;
  LinkSharingVisibility: string;
}
interface DashboardListParams extends PaginationParams {
  search?: string;
  visibility?: DashboardVisibility;
}
interface DashboardListResponse extends PaginatedApiResponse<DashboardListItem> {
  TotalUnfiltered: number;
}
interface DashboardReportData {
  Data: unknown[];
  Entities: Record<string, unknown>;
}
interface DashboardReportParams {
  id: string;
  filter?: Record<string, unknown>;
}
type DashboardVisibility = 'shared' | 'private';
interface DashboardWidget {
  Id: string;
  Type: string;
  Name: string;
  Description: string;
  ChartType: string;
  Source: string;
  X: number;
  Y: number;
  Width: number;
  Height: number;
}
export declare class DashboardsResource extends BaseResource {
  list(params?: DashboardListParams): Promise<DashboardListResponse>;
  listAll(
    params?: Omit<DashboardListParams, '_page' | '_count'>,
  ): AsyncGenerator<DashboardListItem, void, undefined>;
  get(id: string): Promise<Dashboard>;
  getReportData(dashboardId: string, params: DashboardReportParams): Promise<DashboardReportData>;
}
export declare class EventsNamespace {
  readonly webhooks: WebhookConfigsResource;
  readonly webhookLog: WebhookLogResource;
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
  BucketName?: string;
  Path?: string;
}
interface ExportDetail extends ExportItem {
  LastRunDate: string;
  LastRunFile: string;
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
  _order?: string;
  status?: 'active' | 'inactive';
}
export declare class ExportsResource extends BaseResource {
  get(id: string): Promise<ExportDetail>;
  list(params?: ExportListParams): Promise<{
    Exports: ExportItem[];
    Total: number;
  }>;
}
interface FirstComment {
  Id: string;
  Network: string;
  Status: string;
  ScheduledAt: number;
  Text: string;
  CampaignId: string;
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
}
interface FolderListParams {
  folderId?: string;
  q?: string;
  _page?: number;
  _count?: number;
  orderBy?: string;
  orderDir?: 'asc' | 'desc';
}
export declare class FoldersResource extends BaseResource {
  list(params?: FolderListParams): Promise<PaginatedApiResponse<Folder>>;
  get(id: string): Promise<Folder>;
  create(params: CreateFolderParams): Promise<Folder>;
  rename(id: string, name: string): Promise<Folder>;
  delete(id: string): Promise<BaseApiResponse>;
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
  get(credentialId: string, params?: FollowersParams): Promise<FollowerDataPoint[]>;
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
type IntegrationType = 'cd' | 'ga' | 'pardot' | 'netresults' | 'mautic' | 'facebook';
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
  Name: string;
  FirstName: string;
  LastName: string;
  Photo: string | null;
  Phone: string | null;
  IsTracked: boolean;
  Profiles: LeadProfile[];
  RemoteLeads: LeadRemoteLink[];
}
export declare class LeadActivitiesResource extends BaseResource {
  list(params?: LeadActivityListParams): Promise<LeadActivityListResponse>;
  listAll(
    params?: Omit<LeadActivityListParams, '_count' | 'next'>,
  ): AsyncGenerator<LeadActivity, void, undefined>;
  delete(id: string, leadId: string): Promise<BaseApiResponse>;
}
interface LeadActivity {
  Id: string;
  ActivityDate: string;
  AccountId: string;
  LeadId: string;
  Type: string;
  Network: string;
  ProfileId: string;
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
  replace(params: ReplaceLeadLinkParams): Promise<BaseApiResponse>;
}
interface LeadListParams {
  search?: string;
  _page?: number;
  _count?: number;
  all_leads?: boolean;
}
interface LeadProfile {
  Network: string;
  Url: string;
}
interface LeadRemoteLink {
  IntegrationID: string;
  RemoteIdentifier: string;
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
  get(id: string): Promise<Lead>;
  list(params?: LeadListParams): Promise<PaginatedApiResponse<Lead>>;
  listAll(params?: Omit<LeadListParams, '_page' | '_count'>): AsyncGenerator<Lead, void, undefined>;
  delete(id: string): Promise<BaseApiResponse>;
}
interface Link {
  Created: string;
  Hash: string;
  LongUrl: string;
  FinalUrl: string;
  Params: Record<string, string>;
  ShortUrl: string;
}
interface LinkListItem {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  CampaignId: string;
  MessageId: string;
  PostId: string;
  PostlogId: string;
  Hash: string;
  LongUrl: string;
  ShortUrl: string;
  Clicks: number;
  Converts: number;
  CredentialId: string;
}
interface LinkListParams extends PaginationParams {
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
  getByHash(hash: string): Promise<Link>;
  list(params?: LinkListParams): Promise<PaginatedApiResponse<LinkListItem>>;
  listAll(
    params?: Omit<LinkListParams, '_page' | '_count'>,
  ): AsyncGenerator<LinkListItem, void, undefined>;
  update(id: string, params: UpdateLinkParams): Promise<LinkRecord>;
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
}
interface MediaListItem extends MediaItem {
  MimeType: string;
  VideoId: string | null;
  VideoPreview: string | null;
}
interface MediaListParams extends PaginationParams {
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
  get(id: string): Promise<MediaItem>;
  list(params?: MediaListParams): Promise<PaginatedApiResponse<MediaListItem>>;
  listAll(
    params?: Omit<MediaListParams, '_page' | '_count'>,
  ): AsyncGenerator<MediaListItem, void, undefined>;
  create(params: CreateMediaParams): Promise<MediaItem>;
  delete(id: string): Promise<BaseApiResponse>;
}
type MediaType = 'Image' | 'Video' | 'ImageUrl' | 'PDF';
interface Message {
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
  Media: MessageMedia[];
  Tags?: string[];
}
interface MessageListParams extends PaginationParams {
  campaignId?: string;
  ids?: string;
  withTags?: 0 | 1;
  network?: Network;
}
interface MessageMedia {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  Status: string;
  CreatedBy: string;
  ModifiedBy: string;
  Type: string;
  Size: number;
  Resource: string;
  Name: string;
  Description: string;
}
export declare class MessagesResource extends BaseResource {
  get(
    id: string,
    params?: {
      withTags?: 0 | 1;
    },
  ): Promise<Message>;
  list(params?: MessageListParams): Promise<PaginatedApiResponse<Message>>;
  listAll(
    params?: Omit<MessageListParams, '_page' | '_count'>,
  ): AsyncGenerator<Message, void, undefined>;
  create(params: CreateMessageParams): Promise<Message>;
  update(id: string, params: UpdateMessageParams): Promise<Message>;
  delete(id: string): Promise<BaseApiResponse>;
}
type Network =
  | 'Twitter'
  | 'LinkedIn'
  | 'Facebook'
  | 'Instagram'
  | 'YouTube'
  | 'Youtube'
  | 'WeChat'
  | 'Xing';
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
  EmailOnNewAssignment: boolean;
  EmailOnNoteAdded: boolean;
  EmailOnNoteMention: boolean;
  EmailOnStatusChange: boolean;
  SendDailyEmailReport: boolean;
}
export declare class NotificationsResource extends BaseResource {
  get(): Promise<NotificationSettings>;
  update(params: UpdateNotificationParams): Promise<NotificationSettings>;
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
  me(): Promise<MeResponse>;
  getHttpClient(): BaseHttpClient;
}
type OktopostApiCodes = Record<string, Record<string, number>>;
export declare class OktopostApiError extends OktopostError {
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
export declare class OktopostAuthError extends OktopostApiError {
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
export declare class OktopostConfigError extends OktopostError {
  constructor(message: string);
}
export declare class OktopostConnectionError extends OktopostError {
  readonly code?: string;
  constructor(
    message: string,
    options?: {
      cause?: unknown;
    },
  );
}
export declare class OktopostError extends Error {
  readonly statusCode?: number;
  readonly requestId?: string;
  constructor(message: string, statusCode?: number, options?: OktopostErrorOptions);
}
interface OktopostErrorOptions {
  cause?: unknown;
  requestId?: string;
}
type OktopostHook = 'onRequest' | 'onResponse';
export declare class OktopostHookError extends OktopostError {
  readonly hook: OktopostHook;
  constructor(
    hook: OktopostHook,
    message: string,
    statusCode?: number,
    options?: OktopostErrorOptions,
  );
}
export declare class OktopostNotFoundError extends OktopostApiError {
  constructor(message?: string, options?: OktopostApiErrorOptions);
}
export declare class OktopostPermissionError extends OktopostApiError {
  constructor(message?: string, options?: OktopostApiErrorOptions);
}
export declare class OktopostRateLimitError extends OktopostApiError {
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
}
export declare class OktopostResponseBodyError extends OktopostError {
  constructor(message: string, statusCode: number, options?: OktopostErrorOptions);
}
interface OktopostResponseInfo {
  status: number;
  headers: Record<string, string>;
  body: unknown;
  durationMs: number;
}
export declare class OktopostTimeoutError extends OktopostError {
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
  Credentials: string;
  Stats?: PostStats;
  FirstComment?: FirstComment;
}
export declare class PostAnalyticsResource extends BaseResource {
  get(postId: string): Promise<PostAnalyticsStats>;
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
}
interface PostListParams extends PaginationParams {
  campaignId?: string;
  messageId?: string;
  status?: PostStatus;
  createdBy?: string;
  source?: PostSource;
  before?: string;
  after?: string;
}
export declare class PostLogResource extends BaseResource {
  listByPost(postId: string): Promise<Postlog[]>;
  get(id: string, params?: PostlogGetParams): Promise<Postlog>;
}
type PostSource = 'UI' | 'API' | 'Autoposter' | 'Bookmarklet' | 'Board' | 'Embedded';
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
  | 'error';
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
  Status: 'success' | 'failed';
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
  LinkClicks: number;
  Conversions: number;
  Comments: number;
  Likes: number;
  Shares: number;
  ImpressionsAdded: number;
  MediaClicksAdded: number;
  DetailExpandsAdded: number;
  UserFollowsAdded: number;
}
export declare class PostsResource extends BaseResource {
  get(id: string, params?: PostGetParams): Promise<Post>;
  list(params?: PostListParams): Promise<PaginatedApiResponse<Post>>;
  listAll(params?: Omit<PostListParams, '_page' | '_count'>): AsyncGenerator<Post, void, undefined>;
  create(params: CreatePostParams): Promise<Post>;
  update(id: string, params: UpdatePostParams): Promise<Post>;
  changeCampaign(id: string, params: ChangePostCampaignParams): Promise<Post>;
  delete(id: string): Promise<BaseApiResponse>;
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
interface RequestOptions {
  query?: object;
  body?: object;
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
  Status: 'valid' | 'invalid';
  Network: string;
  ImageLink: string;
  NetworkUsername: string;
  NativePostsEnabled: number;
}
interface SocialProfileListParams {
  network?: string;
  includeInvalid?: 0 | 1;
}
export declare class SocialProfilesResource extends BaseResource {
  get(id: string): Promise<SocialProfile>;
  list(params?: SocialProfileListParams): Promise<PaginatedApiResponse<SocialProfile>>;
  update(id: string, params: UpdateSocialProfileParams): Promise<SocialProfile>;
  delete(id: string): Promise<BaseApiResponse>;
  listTargetingPresets(
    id: string,
    params?: TargetingPresetListParams,
  ): Promise<PaginatedApiResponse<TargetingPreset>>;
}
export declare class StoriesResource extends BaseResource {
  get(id: string): Promise<Story>;
  list(params?: StoryListParams): Promise<PaginatedApiResponse<Story>>;
  listAll(
    params?: Omit<StoryListParams, '_page' | '_count'>,
  ): AsyncGenerator<Story, void, undefined>;
  create(params: CreateStoryParams): Promise<Story>;
  update(id: string, params: UpdateStoryParams): Promise<Story>;
  delete(id: string): Promise<BaseApiResponse>;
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
  PreviewFrame: string | null;
  WorkflowId: string | null;
  Messages: StoryMessage[];
  Media: unknown[];
  Topics: string[];
  Tags: string[];
}
interface StoryListParams {
  boardId?: string;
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
  position?: number;
}
interface StreamTab {
  Id: string;
  Name: string;
  Status: string;
  Created: string;
}
export declare class StreamTabsResource extends BaseResource {
  get(id: string): Promise<StreamTab>;
  list(): Promise<PaginatedApiResponse<StreamTab>>;
  create(params: CreateStreamTabParams): Promise<StreamTab>;
  update(id: string, params: UpdateStreamTabParams): Promise<StreamTab>;
  delete(id: string): Promise<BaseApiResponse>;
}
type StreamType = 'keyword' | 'mention' | 'feed' | 'favorite' | 'home' | 'page' | 'tags';
export declare class StreamsNamespace {
  readonly tabs: StreamTabsResource;
  readonly streams: StreamsResource;
  constructor(httpClient: BaseHttpClient);
}
export declare class StreamsResource extends BaseResource {
  list(params?: StreamListParams): Promise<Stream[]>;
  create(params: CreateStreamParams): Promise<Stream>;
  updatePosition(id: string, params: UpdateStreamPositionParams): Promise<Stream>;
  delete(id: string): Promise<BaseApiResponse>;
}
interface Tag {
  Id: string;
  Created: string;
  Tag: string;
  LastUsedDate: string;
}
type TagListParams = PaginationParams;
export declare class TagsResource extends BaseResource {
  get(id: string): Promise<Tag>;
  list(params?: TagListParams): Promise<PaginatedApiResponse<Tag>>;
  listAll(params?: Omit<TagListParams, '_page' | '_count'>): AsyncGenerator<Tag, void, undefined>;
  create(params: CreateTagParams): Promise<Tag>;
  update(id: string, params: UpdateTagParams): Promise<Tag>;
  delete(id: string): Promise<BaseApiResponse>;
}
interface TargetingPreset {
  Id: string;
  CredentialId: string;
  AccountId: string;
  Name: string;
  CompanySize: string[];
  Industry: string[];
  Function: string[];
  Seniority: string[];
  Geography: string[];
  Language: string[];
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
  list(entityId: string): Promise<Team[]>;
  add(entityId: string, params: AddTeamEntitiesParams): Promise<BaseApiResponse>;
  remove(entityId: string, params: RemoveTeamEntitiesParams): Promise<BaseApiResponse>;
}
export declare class TeamsResource extends BaseResource {
  get(id: string): Promise<Team>;
  list(): Promise<PaginatedApiResponse<Team>>;
  listAll(): AsyncGenerator<Team, void, undefined>;
  create(params: CreateTeamParams): Promise<Team>;
  update(id: string, params: UpdateTeamParams): Promise<Team>;
  delete(id: string): Promise<BaseApiResponse>;
}
interface Topic {
  Id: string;
  Name: string;
  BoardId: string;
  Used: string;
  Subscribers: string;
  LastUsedDate: string;
}
interface TopicListParams {
  q?: string;
  boardId?: string;
}
export declare class TopicsResource extends BaseResource {
  list(params?: TopicListParams): Promise<PaginatedApiResponse<Topic>>;
  listAll(
    params?: Omit<TopicListParams, '_page' | '_count'>,
  ): AsyncGenerator<Topic, void, undefined>;
  create(params: CreateTopicParams): Promise<BoardTopic | null>;
  update(id: string, params: UpdateTopicParams): Promise<BoardTopic>;
  delete(id: string): Promise<BaseApiResponse>;
}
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
interface UpdateLinkParams {
  longUrl: string;
}
interface UpdateMessageParams {
  message?: string;
  linkUrl?: string;
  linkTitle?: string;
  description?: string;
  imageUrl?: string;
}
interface UpdateNotificationParams {
  EmailDaily?: 0 | 1;
  EmailWeekly?: 0 | 1;
  EmailCampaignComplete?: 0 | 1;
  EmailOnNewAssignment?: 0 | 1;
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
}
interface UpdateWebhookConfigParams {
  event?: string;
  name?: string;
  url?: string;
  description?: string;
  isEnabled?: 0 | 1;
  isHidden?: 0 | 1;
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
interface UploadListParams extends PaginationParams {
  status?: UploadStatus;
  source?: string;
}
type UploadStatus = 'pending' | 'failed' | 'complete';
export declare class UploadsResource extends BaseResource {
  get(id: string): Promise<Upload>;
  list(params?: UploadListParams): Promise<PaginatedApiResponse<Upload>>;
  listAll(
    params?: Omit<UploadListParams, '_page' | '_count'>,
  ): AsyncGenerator<Upload, void, undefined>;
  create(params: CreateUploadParams): Promise<Upload>;
  validateVideo(mediaId: string): Promise<Record<string, VideoValidation>>;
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
  LastLogin: string;
  LastBoardLogin: string;
  HasBrowserExtension: number;
  LinkedInId: string;
  LinkedInName: string;
  LinkedInImageUrl: string;
  TwitterId: string;
  TwitterName: string;
  TwitterImageUrl: string;
  FacebookId: string;
  FacebookName: string;
  FacebookImageUrl: string;
  Timezone: string;
}
interface UserListItem {
  Id: string;
  Name: string;
  Email: string;
  LastLogin: string;
  Role: UserRole;
  Timezone: string;
}
interface UserListParams extends PaginationParams {
  q?: string;
}
type UserRole = 'admin' | 'publisher' | 'contributor' | 'read';
export declare class UsersResource extends BaseResource {
  get(id: string): Promise<User>;
  list(params?: UserListParams): Promise<PaginatedApiResponse<UserListItem>>;
  listAll(
    params?: Omit<UserListParams, '_page' | '_count'>,
  ): AsyncGenerator<UserListItem, void, undefined>;
  create(params: CreateUserParams): Promise<User>;
  update(id: string, params: UpdateUserParams): Promise<User>;
  delete(id: string): Promise<BaseApiResponse>;
}
interface VideoValidation {
  isValid: boolean;
  errors: string[];
}
interface WebhookConfig {
  Id: string;
  Name: string;
  Description: string;
  Event: string;
  Url: string;
  LastExecutionDate: string;
  IsEnabled: number;
  IsHidden: number;
  Created: string;
  Modified: string;
  Secret?: string;
}
interface WebhookConfigListParams {
  event?: string;
  name?: string;
  _order?: string;
  _page?: number;
  _count?: 20 | 25 | 50 | 100;
}
export declare class WebhookConfigsResource extends BaseResource {
  get(id: string): Promise<WebhookConfig>;
  list(params?: WebhookConfigListParams): Promise<PaginatedApiResponse<WebhookConfig>>;
  listAll(
    params?: Omit<WebhookConfigListParams, '_page' | '_count'>,
  ): AsyncGenerator<WebhookConfig, void, undefined>;
  create(params: CreateWebhookConfigParams): Promise<WebhookConfig>;
  update(id: string, params: UpdateWebhookConfigParams): Promise<WebhookConfig>;
  delete(id: string): Promise<BaseApiResponse>;
}
interface WebhookLogEntry {
  Id: string;
  WebhookPayloadId: string;
  Created: string;
  ResponseCode: number;
  ExecutionTime: number;
  Payload: {
    event: string;
    data: Record<string, unknown>;
  };
}
export declare class WebhookLogResource extends BaseResource {
  list(webhookId: string): Promise<PaginatedApiResponse<WebhookLogEntry>>;
}
interface Workflow {
  Id: string;
  Created: string;
  Name: string;
  Status: 'active' | 'inactive';
  Steps?: WorkflowStep[];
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
interface WorkflowItem {
  Id: string;
  CreatedBy: string;
  Status: string;
  StepId: string;
  WorkflowId: string;
  MessageId: string;
}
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
interface WorkflowItemNoteListResponse {
  Authors: Record<string, WorkflowNoteAuthor>;
  Notes: WorkflowItemNote[];
}
export declare class WorkflowItemNotesResource extends BaseResource {
  list(itemId: string): Promise<WorkflowItemNoteListResponse>;
  create(itemId: string, note: string): Promise<BaseApiResponse>;
}
export declare class WorkflowItemsResource extends BaseResource {
  list(params?: WorkflowItemListParams): Promise<WorkflowItemListResponse>;
  create(params: CreateWorkflowItemParams): Promise<WorkflowItem>;
  approve(id: string, params?: ApproveRejectParams): Promise<WorkflowItem>;
  reject(id: string, params?: ApproveRejectParams): Promise<WorkflowItem>;
  delete(id: string): Promise<BaseApiResponse>;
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
  get(id: string): Promise<WorkflowStep>;
  list(params?: WorkflowStepListParams): Promise<WorkflowStep[]>;
}
export declare class WorkflowsResource extends BaseResource {
  get(id: string, params?: WorkflowGetParams): Promise<Workflow>;
  list(params?: WorkflowListParams): Promise<Workflow[]>;
}
export declare function collectAll<T>(iterable: AsyncIterable<T>): Promise<T[]>;
export type {
  AddBoardMessageParams,
  AddTeamEntitiesParams,
  Advocate,
  AdvocateCustomField,
  AdvocateGetParams,
  AdvocateListItem,
  AdvocateListParams,
  AdvocateProfile,
  AdvocateShare,
  ApproveRejectParams,
  AssignConversationParams,
  BaseApiResponse,
  Board,
  BoardConfig,
  BoardTopic,
  BulkInviteAdvocateEntry,
  BulkInviteAdvocateError,
  BulkInviteAdvocatesParams,
  BulkInviteAdvocatesResponse,
  CalendarCampaign,
  CalendarCredential,
  CalendarFilters,
  CalendarMessage,
  CalendarParams,
  CalendarPost,
  CalendarResponse,
  Campaign,
  CampaignGetParams,
  CampaignListItem,
  CampaignListParams,
  CampaignStatus,
  CannedResponse,
  CannedResponseAuthor,
  CannedResponseListParams,
  CannedResponseVisibility,
  ChangePostCampaignParams,
  Click,
  ClickListParams,
  Cname,
  Comment,
  CommentListParams,
  CommentsByPostlogParams,
  Conversation,
  ConversationAssignment,
  ConversationItemType,
  ConversationListParams,
  ConversationListResponse,
  ConversationStatus,
  ConversationTag,
  ConversationTagListParams,
  ConversationTagOrder,
  ConversationTagPageSize,
  ConversationTagRef,
  ConversationTimeline,
  ConversationTimelineContent,
  ConversationTimelineEntry,
  ConversationTimelineEvent,
  ConversationTimelineParams,
  ConversionTag,
  CreateCampaignParams,
  CreateCannedResponseParams,
  CreateCnameParams,
  CreateCustomCalendarEventParams,
  CreateFolderParams,
  CreateMediaParams,
  CreateMessageParams,
  CreatePostParams,
  CreateSalesforceCaseParams,
  CreateStoryParams,
  CreateStreamParams,
  CreateStreamTabParams,
  CreateTagParams,
  CreateTeamParams,
  CreateTopicParams,
  CreateUploadParams,
  CreateUserParams,
  CreateWebhookConfigParams,
  CreateWorkflowItemParams,
  CustomCalendarEvent,
  CustomCalendarEventCampaign,
  CustomCalendarEventListParams,
  Dashboard,
  DashboardListItem,
  DashboardListParams,
  DashboardListResponse,
  DashboardReportData,
  DashboardReportParams,
  DashboardVisibility,
  DashboardWidget,
  ExportDestination,
  ExportDetail,
  ExportItem,
  ExportListParams,
  Folder,
  FolderListParams,
  FollowerDataPoint,
  FollowersParams,
  HttpClientConfig,
  HttpMethod,
  IntegrationType,
  InviteAdvocateParams,
  InviteAdvocatesResponse,
  InvitedAdvocateUser,
  Lead,
  LeadActivity,
  LeadActivityListParams,
  LeadActivityListResponse,
  LeadListParams,
  LeadProfile,
  LeadRemoteLink,
  Link,
  LinkListItem,
  LinkListParams,
  LinkRecord,
  MeResponse,
  MediaItem,
  MediaListItem,
  MediaListParams,
  MediaType,
  Message,
  MessageListParams,
  MessageMedia,
  Network,
  NotificationSettings,
  OktopostApiCodes,
  OktopostApiErrorOptions,
  OktopostApiErrors,
  OktopostConfig,
  OktopostErrorOptions,
  OktopostHook,
  OktopostRateLimitErrorOptions,
  OktopostRateLimitKind,
  OktopostRequestInfo,
  OktopostResponseInfo,
  PaginatedApiResponse,
  PaginationParams,
  Post,
  PostAnalyticsStats,
  PostGetParams,
  PostListParams,
  PostSource,
  PostStats,
  PostStatus,
  Postlog,
  PostlogGetParams,
  PostlogStats,
  RemoveBoardMessageParams,
  RemoveTeamEntitiesParams,
  ReplaceLeadLinkParams,
  ReplyConversationParams,
  RequestOptions,
  SingleApiResponse,
  SocialProfile,
  SocialProfileListParams,
  Story,
  StoryListParams,
  StoryMessage,
  Stream,
  StreamListParams,
  StreamTab,
  StreamType,
  Tag,
  TagListParams,
  TargetingPreset,
  TargetingPresetListParams,
  Team,
  Topic,
  TopicListParams,
  UpdateCampaignParams,
  UpdateCnameParams,
  UpdateConversationTagParams,
  UpdateCustomCalendarEventParams,
  UpdateLinkParams,
  UpdateMessageParams,
  UpdateNotificationParams,
  UpdatePostParams,
  UpdateSocialProfileParams,
  UpdateStoryParams,
  UpdateStreamPositionParams,
  UpdateStreamTabParams,
  UpdateTagParams,
  UpdateTeamParams,
  UpdateTopicParams,
  UpdateUserParams,
  UpdateWebhookConfigParams,
  Upload,
  UploadListParams,
  UploadStatus,
  User,
  UserListItem,
  UserListParams,
  UserRole,
  VideoValidation,
  WebhookConfig,
  WebhookConfigListParams,
  WebhookLogEntry,
  Workflow,
  WorkflowApprover,
  WorkflowGetParams,
  WorkflowItem,
  WorkflowItemAuthor,
  WorkflowItemListParams,
  WorkflowItemListResponse,
  WorkflowItemNote,
  WorkflowItemNoteListResponse,
  WorkflowListParams,
  WorkflowNoteAuthor,
  WorkflowStep,
  WorkflowStepListParams,
};

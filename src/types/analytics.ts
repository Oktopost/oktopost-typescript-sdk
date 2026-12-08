import type { PaginatedApiResponse, PaginationParams } from './common.js';

export interface PostAnalyticsStats {
  LinkClicks: number;
  Conversions: number;
  Comments: number;
  Likes: number;
  Shares: number;
  ImpressionsAdded: number;
}

export interface FollowerDataPoint {
  Followers: number;
  FollowersAdded: number;
  HistoryDate: string;
}

export interface FollowersParams {
  fromDate?: string;
  toDate?: string;
}

export interface Click {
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

/**
 * `created`, `campaignName`, `credentialName` or `convertedDate`, optionally followed by `,0`
 * (descending) or `,1` (ascending). Keys joined by `|` sort by each in turn, for example
 * `campaignName,1|created,0`; the type takes up to three, the API any number. Defaults to
 * `created,0`, newest first.
 */
export type ClickOrder =
  | `${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}`
  | `${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}|${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}`
  | `${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}|${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}|${'created' | 'campaignName' | 'credentialName' | 'convertedDate'}${'' | ',0' | ',1'}`;

export interface ClickListParams {
  _page?: number;
  /** Defaults to 25. */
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

export interface ExportDestination {
  Email?: string;
  FirstName?: string;
  LastName?: string;
  AccountName?: string;
  Container?: string;
  Host?: string;
  Port?: number;
  Timeout?: number;
  Directory?: string;
  /** `''`: the API blanks the FTP and SFTP user name. */
  Username?: string;
  /** `''`: the API blanks the FTP and SFTP password. */
  Password?: string;
  /** `''`: the API blanks the Azure and S3 key. */
  Key?: string;
  /** `''`: the API blanks the S3 secret. */
  Secret?: string;
  BucketName?: string;
  Path?: string;
}

export interface ExportItem {
  Id: string;
  DestinationType: string;
  Destination: ExportDestination;
  Type: string;
  Frequency: string;
  TimeRange: string;
  Status: 'active' | 'inactive';
}

export interface ExportDetail extends Omit<ExportItem, 'Status'> {
  /** `hidden` for an export that `list()` leaves out. */
  Status: 'active' | 'inactive' | 'hidden';
  /** When the last file was made. Absent until the export has made one. */
  LastRunDate?: string;
  /** A download link to the last file. Absent until the export has made one. */
  LastRunFile?: string;
}

/**
 * `type`, `displayType`, `status`, `dest`, `last` (the last run) or `freq`, optionally followed by
 * `,0` (descending) or `,1` (ascending). Keys joined by `|` sort by each in turn, for example
 * `status,1|last,0`; the type takes up to three, the API any number.
 */
export type ExportOrder =
  | `${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}`
  | `${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}|${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}`
  | `${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}|${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}|${'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'}${'' | ',0' | ',1'}`;

export interface ExportListParams {
  _page?: number;
  /** Another key gets an empty list, not an error: the API answers `Exports: []`, `Total: -1`. */
  _order?: ExportOrder;
  status?: 'active' | 'inactive';
}

export type DashboardVisibility = 'shared' | 'private';

export interface DashboardListItem {
  Id: string;
  Name: string | null;
  Description: string | null;
  Visibility: DashboardVisibility;
  CreatedBy: string | null;
  Created: string;
  UserId: string | null;
  IsFavorite: boolean;
  CreatorName: string | null;
  /** Only when the account has link sharing for dashboards. */
  LinkSharingVisibility?: 'none' | 'anyone' | 'anyone_with_password';
}

/**
 * A preset period, such as `last_30_days` or `current_quarter`, with `From` and `To` `null`; or a
 * custom range, with `Type` `null`.
 */
export interface DashboardDatePeriod {
  Type: string | null;
  From: string | null;
  To: string | null;
}

/** A report widget. Pass its `Id` to `getReportData()`. */
export interface DashboardReportWidget {
  Id: string;
  Created: string;
  Modified: string;
  CreatedBy: string;
  ModifiedBy: string;
  Name: string;
  Description: string;
  /** JSON text, such as `{"showHeadline":"0"}`, or `''`. */
  Metadata: string;
  Type: 'report';
  ChartType: string;
  Source: string;
  /** The same as `Source`. */
  SubjectType: string;
  Groups: string[];
  Metrics: string[];
  OrderBy: Array<{ Field: string; Direction: 'ascending' | 'descending' }>;
  /** The widget's filter: `Metrics`, `Dimensions`, `Tags`, `DateRange` and `CustomFields`. */
  Filter: Record<string, unknown>;
  Limit: number | null;
  DatePeriod: DashboardDatePeriod;
}

export interface DashboardTextWidget {
  Id: string;
  Created: string;
  Modified: string;
  CreatedBy: string;
  ModifiedBy: string;
  Name: string;
  Description: string;
  /** JSON text, such as `{"showHeadline":"0"}`, or `''`. */
  Metadata: string;
  Type: 'text';
  Content: string;
}

/** A widget of a dashboard. The API does not send its position or size on the grid. */
export type DashboardWidget = DashboardReportWidget | DashboardTextWidget;

export interface Dashboard {
  Id: string;
  Created: string;
  Modified: string;
  CreatedBy: string;
  ModifiedBy: string;
  Name: string;
  Description: string;
  Visibility: DashboardVisibility;
  DatePeriod: DashboardDatePeriod;
  /**
   * The dashboard's filters by source, such as `post` or `clicks`, each with `Metrics`,
   * `Dimensions`, `Tags`, `DateRange` and `CustomFields`; `{}` when there are none.
   */
  Filters: Record<string, Record<string, unknown>>;
  IsFavorite: boolean;
  Widgets: DashboardWidget[];
}

export interface DashboardListParams extends Omit<PaginationParams, '_count' | '_order'> {
  /** Any positive integer; defaults to 25. */
  _count?: number;
  /**
   * One of `name`, `description`, `visibility`, `createdBy`, `creatorName`, `createdOn` and
   * `linkSharingVisibility`, optionally followed by `,0` (descending, the default) or `,1`
   * (ascending). Without it, or with another key, favourites come first, then the newest.
   */
  _order?: `${'name' | 'description' | 'visibility' | 'createdBy' | 'creatorName' | 'createdOn' | 'linkSharingVisibility'}${'' | ',0' | ',1'}`;
  search?: string;
  visibility?: DashboardVisibility;
}

export interface DashboardListResponse extends PaginatedApiResponse<DashboardListItem> {
  TotalUnfiltered: number;
}

export interface DashboardReportParams {
  id: string;
  filter?: Record<string, unknown>;
}

export interface DashboardReportData {
  /**
   * The report's rows. For a KPI widget (`total-compare`), one row, or `{ Prev, Current }` when
   * the dashboard compares with a previous period.
   */
  Data: Array<Record<string, unknown>> | Record<string, unknown>;
  /**
   * The entities the rows refer to, by column, such as the names of the campaigns by id; `{}`
   * when the rows refer to none. Not sent for a KPI widget.
   */
  Entities?: Record<string, unknown>;
  /** The extended view of a widget shown extended, as its own report data. */
  Extended?: DashboardReportData;
}

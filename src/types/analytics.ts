import type { Flag, Page, PaginationParams, SortOrder } from './common.js';

/**
 * Totals since the post went out. A metric the network does not report is `0`, and so is every
 * metric of a post that was not sent.
 */
export interface PostAnalyticsStats {
  LinkClicks: number;
  Conversions: number;
  Comments: number;
  Likes: number;
  Shares: number;
  /** A total like the others, despite the name. */
  ImpressionsAdded: number;
}

/**
 * One day of a profile's followers. Except on TikTok, `-1` means the API has no number for that
 * day: leave such values out of sums and charts.
 */
export interface FollowerDataPoint {
  Followers: number;
  /**
   * The followers gained. A day with a loss is `0` or `-1`, except on TikTok, where it is negative.
   */
  FollowersAdded: number;
  HistoryDate: string;
}

export interface FollowersParams {
  /**
   * `YYYY-MM-DD`, included. Defaults to 30 days before today: send it together with an earlier
   * `toDate`.
   */
  fromDate?: string | undefined;
  /** `YYYY-MM-DD`, included. Defaults to today. */
  toDate?: string | undefined;
}

export interface Click {
  Id: string;
  Created: string;
  CampaignId: string;
  MessageId: string;
  PostId: string;
  PostlogId: string;
  /** `''` when the click is of a visitor without a known email. */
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
  /** When the click converted; `0000-00-00 00:00:00` when it did not. */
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
 * (descending, the default) or `,1` (ascending). Keys joined by `|` sort by each in turn, for
 * example `campaignName,1|created,0`; the type takes up to three, the API any number. Defaults to
 * `created,0`, newest first.
 */
export type ClickOrder = SortOrder<'created' | 'campaignName' | 'credentialName' | 'convertedDate'>;

export interface ClickListParams {
  _page?: number | undefined;
  /** Defaults to 25. */
  _count?: 10 | 25 | 50 | 100 | 200 | undefined;
  _order?: ClickOrder | undefined;
  convertsOnly?: Flag | undefined;
  messageId?: string | undefined;
  leadId?: string | undefined;
  campaignId?: string | undefined;
  visitorId?: string | undefined;
  /**
   * Clicks made before this moment, itself left out: `YYYY-MM-DD HH:MM:SS` in UTC. With `_order`,
   * always send the direction too (`campaignName,1`).
   */
  before?: string | undefined;
  /**
   * Clicks made at this moment or later, in the same form as `before`. With `_order`, always send
   * the direction too.
   */
  after?: string | undefined;
}

export interface ExportDestination {
  /** The addresses the file goes to; a single address on an older export. */
  Email?: string | string[];
  Description?: string;
  /** Only on an older export. */
  FirstName?: string;
  /** Only on an older export. */
  LastName?: string;
  AccountName?: string;
  Container?: string;
  Host?: string;
  Port?: number;
  Timeout?: number;
  Directory?: string;
  /** Of an FTP or SFTP destination. */
  Username?: string;
  /** Of an FTP or SFTP destination. */
  Password?: string;
  /** Of an Azure or S3 destination. */
  Key?: string;
  /** Of an S3 destination. */
  Secret?: string;
  BucketName?: string;
  Path?: string;
  /** The region of the S3 bucket. Absent on an older export. */
  Region?: string;
  /** Of a Slack destination. */
  IncomingWebhookURL?: string;
}

export interface ExportItem {
  Id: string;
  DestinationType: string;
  Destination: ExportDestination;
  Type: string;
  /** In words, such as `Every Monday at 09:00 AM`. The hour is in UTC. */
  Frequency: string;
  TimeRange: string;
  Status: 'active' | 'inactive';
}

export interface ExportDetail extends Omit<ExportItem, 'Status'> {
  /** `hidden` for an export that `list()` leaves out. */
  Status: 'active' | 'inactive' | 'hidden';
  /**
   * When the last file expires, not when it was made: by default seven days after. Absent when the
   * export made no file in the past year.
   */
  LastRunDate?: string;
  /**
   * A download link to the last file, good for 15 minutes: call `get()` again for a new one. Absent
   * when the export made no file in the past year.
   */
  LastRunFile?: string;
}

/**
 * `type`, `displayType`, `status`, `dest`, `last` (the last run) or `freq`, optionally followed by
 * `,0` (descending, the default) or `,1` (ascending). Keys joined by `|` sort by each in turn, for
 * example `status,1|last,0`; the type takes up to three, the API any number. With another key the
 * list comes back empty, with `Total: -1`.
 */
export type ExportOrder = SortOrder<'type' | 'displayType' | 'status' | 'dest' | 'last' | 'freq'>;

export interface ExportListParams {
  /** Zero-based. A page holds 20 exports; the size cannot be changed. */
  _page?: number | undefined;
  _order?: ExportOrder | undefined;
  status?: 'active' | 'inactive' | undefined;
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
  _count?: number | undefined;
  /**
   * One of `name`, `description`, `visibility`, `createdBy`, `creatorName`, `createdOn` and
   * `linkSharingVisibility`, optionally followed by `,0` (descending, the default) or `,1`
   * (ascending). Without it, or with another key, favourites come first, then the newest.
   */
  _order?:
    | `${'name' | 'description' | 'visibility' | 'createdBy' | 'creatorName' | 'createdOn' | 'linkSharingVisibility'}${'' | ',0' | ',1'}`
    | undefined;
  search?: string | undefined;
  visibility?: DashboardVisibility | undefined;
}

export interface DashboardListResponse extends Page<DashboardListItem> {
  TotalUnfiltered: number;
}

export interface DashboardReportParams {
  /**
   * The `Id` of a report widget, from `Widgets` of `get()`, not of the dashboard. A text widget has
   * no data: its id is a 400.
   */
  id: string;
  /**
   * Applied on top of the filters of the dashboard and the widget. A condition on the same
   * dimension or date range, on the same metric or tag column with the same operator, or on custom
   * fields with the same operator, replaces theirs; the others are added.
   *
   * Its keys, each optional: `dimensions: [{ column, values }]`,
   * `metrics: [{ metric, operator, value }]`, `tags: [{ column, operator, value }]`,
   * `customFields: [{ operator, value }]` and `dateRange: { column, datePeriod: { type } }` or
   * `{ column, datePeriod: { from, to } }`. Write them in lower camel case, also when you copy a
   * filter of a widget. The `value` of a tag or a custom field condition is a list: a tag condition
   * with a string is ignored, so the report comes back without it. `tags: ''` removes the tag
   * conditions of the dashboard and the widget.
   */
  filter?: object | undefined;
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

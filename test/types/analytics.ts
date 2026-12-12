// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// Each fixture is what the API sends, shaped from the PHP cited next to it, assigned to the SDK
// type: a field the type lacks, a required field the API leaves out, or a value outside a union
// fails the typecheck.
import { expectTypeOf } from 'vitest';
import type {
  Dashboard,
  DashboardListItem,
  DashboardReportData,
  DashboardReportWidget,
  DashboardTextWidget,
  ExportDetail,
  ExportItem,
} from '../../src/types/analytics.js';

// Exports
// ExportResponseFormatter.php:206-227 blanks the credentials of each destination.
const s3: ExportItem = {
  Id: '032000000000001',
  DestinationType: 'S3_bucket',
  // S3Config.php:23-31.
  Destination: { Key: '', Secret: '', BucketName: 'reports', Path: '/weekly', Region: 'us-east-1' },
  Type: 'Posts',
  Frequency: 'Every Monday at 09:00 AM',
  TimeRange: 'Last 7 Days',
  Status: 'active',
};

// The other destinations come as stored (EmailLinkConfig.php:16-33, SlackConfig.php); a row saved
// before EmailLinkConfig took a list holds one address with a first and a last name.
{
  const email: ExportItem = {
    ...s3,
    DestinationType: 'email',
    Destination: { Email: ['ann@example.com', 'bo@example.com'], Description: 'Weekly posts' },
  };
  const olderEmail: ExportItem = {
    ...s3,
    DestinationType: 'email',
    Destination: { Email: 'ann@example.com', FirstName: 'Ann', LastName: 'Lee' },
  };
  const slack: ExportItem = {
    ...s3,
    DestinationType: 'Slack',
    Destination: { IncomingWebhookURL: 'encrypted' },
  };

  void [email, olderEmail, slack];
}

// Get adds the last file only once there is one, and can be hidden (BiExportController.php:21-48)
{
  const neverRun: ExportDetail = { ...s3, Status: 'hidden' };
  const run: ExportDetail = {
    ...s3,
    LastRunDate: '2026-12-01 06:00:00',
    LastRunFile: 'https://files.example.com/export.csv',
  };

  void [neverRun, run];
}

// Dashboards
// A list row may lack its author and link sharing (DashboardQuery.php:40-76,217-229)
{
  // Dashboard.Name is VARCHAR(256) NULL (squids/db/2020/07/12/App_AddDashboardTable/main.sql:10).
  const legacy: DashboardListItem = {
    Id: 'dsh000000000001',
    Name: null,
    Description: null,
    Visibility: 'shared',
    CreatedBy: null,
    Created: '2022-01-01 09:00:00',
    UserId: null,
    IsFavorite: false,
    CreatorName: null,
  };
  const shared: DashboardListItem = {
    ...legacy,
    Name: 'Weekly',
    Description: 'Weekly numbers',
    CreatedBy: '00A000000000001',
    UserId: '00A000000000001',
    CreatorName: 'Ann Lee',
    LinkSharingVisibility: 'anyone_with_password',
  };

  void [legacy, shared];
}

// Get sends the dashboard without Type and Teams, and widgets without a position (DashboardMapper.php:96-123)
{
  // AbstractWidget.php:230-242 and Report.php:704-718.
  const report: DashboardReportWidget = {
    Id: 'wgt000000000001',
    Created: '2026-11-01 09:00:00',
    Modified: '2026-11-01 09:00:00',
    CreatedBy: '00A000000000001',
    ModifiedBy: '00A000000000001',
    Type: 'report',
    Name: 'Clicks by network',
    Description: '',
    Metadata: '{"showHeadline":"0"}',
    ChartType: 'bar',
    Source: 'post',
    SubjectType: 'post',
    Groups: ['Network'],
    Metrics: ['Clicks'],
    OrderBy: [{ Field: 'Clicks', Direction: 'descending' }],
    // Filter::flatArray always sends the five keys (Filter.php:186-198).
    Filter: { Metrics: [], Dimensions: [], Tags: [], DateRange: null, CustomFields: [] },
    Limit: null,
    DatePeriod: { Type: 'last_30_days', From: null, To: null },
  };
  // TextWidget.php:14-19.
  const text: DashboardTextWidget = {
    Id: 'wgt000000000002',
    Created: '2026-11-01 09:00:00',
    Modified: '2026-11-01 09:00:00',
    CreatedBy: '00A000000000001',
    ModifiedBy: '00A000000000001',
    Type: 'text',
    Name: 'Notes',
    Description: '',
    Metadata: '',
    Content: 'Numbers refresh every morning.',
  };
  const dashboard: Dashboard = {
    Id: 'dsh000000000001',
    Created: '2026-11-01 09:00:00',
    Modified: '2026-11-02 09:00:00',
    CreatedBy: '00A000000000001',
    ModifiedBy: '00A000000000001',
    Name: 'Weekly',
    Description: '',
    Visibility: 'shared',
    DatePeriod: { Type: null, From: '2026-11-01', To: '2026-11-30' },
    // Filters::flatArray keys each filter by its source (Filters.php:83-93).
    Filters: { post: report.Filter },
    IsFavorite: true,
    Widgets: [report, text],
  };

  // The SDK turns the [] PHP sends for no filters into {} (dashboards.get).
  expectTypeOf<Dashboard['Filters']>().toEqualTypeOf<Record<string, Record<string, unknown>>>();
  expectTypeOf<Dashboard>().not.toHaveProperty('Type');
  expectTypeOf<Dashboard>().not.toHaveProperty('Teams');
  type Position = 'X' | 'Y' | 'Width' | 'Height';
  expectTypeOf<keyof DashboardReportWidget & Position>().toBeNever();
  expectTypeOf<keyof DashboardTextWidget & Position>().toBeNever();
  // @ts-expect-error - a text widget has no chart
  const textChart: DashboardTextWidget = { ...text, ChartType: 'bar' };
  void [dashboard, textChart];
}

// Report data is rows with entities, or one KPI row without them (Formatter.php:73-106,281-331)
{
  const rows: DashboardReportData = {
    Data: [{ CampaignID: '002000000000001', Clicks: 12 }],
    Entities: { CampaignID: { '002000000000001': { Name: 'Product launch' } } },
  };
  const kpi: DashboardReportData = {
    Data: { Prev: { Clicks: 8 }, Current: { Clicks: 12 } },
    Extended: { Data: [{ Date: '2026-11-01', Clicks: 3 }], Entities: {} },
  };

  // The SDK turns the [] PHP sends for no entities into {} (dashboards.getReportData).
  expectTypeOf<DashboardReportData['Entities']>().toEqualTypeOf<
    Record<string, unknown> | undefined
  >();
  void [rows, kpi];
}

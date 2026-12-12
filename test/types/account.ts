// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// Each fixture is what the API sends, shaped from the PHP cited next to it, assigned to the SDK
// type: a field the type lacks, a required field the API leaves out, or a value outside a union
// fails the typecheck.
import { expectTypeOf } from 'vitest';
import type {
  Cname,
  CreateIntegrationParams,
  CreateUserParams,
  NotificationSettings,
  SocialProfile,
  SocialProfileListParams,
  TargetingPreset,
  UpdateNotificationParams,
  UpdateUserParams,
  User,
  UserLanguage,
  UserListItem,
} from '../../src/types/account.js';
import type { Flag } from '../../src/types/common.js';

// Users
// User::getData (User.php:194-218) with Timezone and Language (UserController.php:69-78).
const created: User = {
  Id: '00A000000000002',
  Created: '2026-12-01 09:00:00',
  Modified: '2026-12-01 09:00:00',
  Status: 'active',
  Name: 'Ann Lee',
  FirstName: 'Ann',
  LastName: 'Lee',
  Email: 'ann@example.com',
  Gender: null,
  PictureUrl: '',
  LastLogin: '',
  LastBoardLogin: '',
  // The 'Boolean' type User.php:206 declares matches no cast in BaseObject.php:700-716.
  HasBrowserExtension: '',
  LinkedInId: '',
  LinkedInName: '',
  LinkedInImageUrl: '',
  TwitterId: '',
  TwitterName: '',
  TwitterImageUrl: '',
  FacebookId: '',
  FacebookName: '',
  FacebookImageUrl: '',
  PrimaryAccountId: null,
  Timezone: 'UTC',
  Language: 'en',
};

// Get adds the teams of a user in a team (UserController.php:92-100)
{
  const fetched: User = {
    ...created,
    HasBrowserExtension: 1,
    Teams: [{ Id: '025000000000001', Name: 'EMEA' }],
  };

  void fetched;
}

// A list row names a custom role by its name (QueryUsers.php:21-30)
{
  const row: UserListItem = {
    Id: '00A000000000002',
    Name: 'Ann Lee',
    Email: 'ann@example.com',
    LastLogin: '2026-12-01 09:00:00',
    Role: 'Regional editor',
    Timezone: 'UTC',
    Language: 'en',
  };

  void row;
}

// A user can be created without a password or a time zone, and with a custom role's id
// (UserController.php:20-39,55-67,110-140; User.php:815-818 sets a random password).
{
  const minimal: CreateUserParams = {
    firstName: 'Ann',
    lastName: 'Lee',
    email: 'ann@example.com',
    role: 'publisher',
  };
  const customRole: CreateUserParams = { ...minimal, role: '020000000000001', language: 'de' };
  // @ts-expect-error - the account already has its owner (UserController.php:24-28)
  const owner: CreateUserParams = { ...minimal, role: 'owner' };
  // @ts-expect-error - approver is refused too (UserController.php:120)
  const approver: CreateUserParams = { ...minimal, role: 'approver' };
  // @ts-expect-error - not one of Language::getAll() (UserController.php:43)
  const klingon: UpdateUserParams = { language: 'tlh' };
  // Language.php:13-19.
  const languages: UserLanguage[] = ['de', 'en', 'es', 'fr', 'ja', 'nl', 'pt'];

  void [minimal, customRole, owner, approver, klingon, languages];
}

// Social profiles
// CredentialMapper.php:15-23.
const fetched: SocialProfile = {
  Id: '003000000000001',
  Created: '2026-11-01 09:00:00',
  Name: 'Oktopost',
  DisplayName: 'Oktopost',
  Status: 'deleted',
  Network: 'LinkedIn',
  ImageLink: 'https://media.example.com/logo.png',
  NetworkUsername: 'oktopost',
  NativePostsEnabled: 0,
  NetworkAccountId: '1234567',
  Teams: [{ Id: '025000000000001', Name: 'EMEA' }],
};

// A list row has neither NetworkAccountId nor Teams (QueryCredentials.php:34-44)
{
  const row: SocialProfile = {
    Id: fetched.Id,
    Created: fetched.Created,
    Name: fetched.Name,
    DisplayName: fetched.DisplayName,
    Status: 'valid',
    Network: fetched.Network,
    ImageLink: fetched.ImageLink,
    NetworkUsername: fetched.NetworkUsername,
    NativePostsEnabled: 1,
  };

  // @ts-expect-error - the API writes it as Youtube
  const misspelled: SocialProfile['Network'] = 'YouTube';

  void [fetched, row, misspelled];
}

// includeIsAdvocateAttached adds a boolean to each list row (QueryCredentials.php:92-111)
{
  const params: SocialProfileListParams = { includeIsAdvocateAttached: 1 };
  const attached: SocialProfile = { ...fetched, IsAdvocateAttached: false };

  expectTypeOf<SocialProfile['IsAdvocateAttached']>().toEqualTypeOf<boolean | undefined>();
  void [params, attached];
}

// Targeting presets
// A LinkedIn preset nulls what it does not target and names each place (AudienceTargetingPresetService.php:258-354)
{
  const preset: TargetingPreset = {
    Id: '0tp000000000001',
    CredentialId: '003000000000001',
    AccountId: '001000000000001',
    Name: 'EMEA engineers',
    CompanySize: null,
    Industry: ['4'],
    Function: ['8'],
    Seniority: null,
    Geography: [{ value: 'urn:li:geo:100506914', name: 'Europe' }],
    Language: null,
    Gender: null,
    MinAge: 0,
    MaxAge: 0,
    Education: 0,
    Interests: null,
  };
  const anyIndustry: TargetingPreset = { ...preset, Industry: null };

  void [preset, anyIndustry];
}

// Cnames
// Get, create and update send the certificate fields; list rows do not (CnameController.php:57,77,97; QueryCname.php:21-27)
{
  const row: Cname = {
    Id: '0CN000000000001',
    Created: '2026-11-01 09:00:00',
    Modified: '2026-11-01 09:00:00',
    AccountId: '001000000000001',
    Name: 'go.example.com',
  };
  // Cname.php:31-34, CertificateState.php:13-15.
  const fetched: Cname = {
    ...row,
    IsSecure: false,
    NextGenerateDate: '2026-12-01 00:00:00',
    CertificateState: 'pending',
    CertificateId: null,
  };

  void [row, fetched];
}

// Notifications
// NotificationController.php:83-93: every key but the Inbox ones, hidden ones forced to false.
const withoutInbox: NotificationSettings = {
  EmailDaily: true,
  EmailWeekly: false,
  EmailCampaignComplete: true,
  EmailPostFailed: true,
  EmailFirstCommentPublishingFailed: true,
  EmailNoteMention: true,
  EmailSocialListeningWeekly: false,
  EmailApprovalStepItemAdded: false,
  EmailApprovalItemRejected: false,
  EmailApprovalItemApproved: false,
  EmailApprovalItemRemoved: false,
  EmailApprovalItemDeleted: false,
  EmailPostExpired: false,
  EmailExpiredPostRemoved: false,
  EmailPostExpirationReminder: false,
  EmailStepApproversListChanged: false,
};

// The Inbox keys come only with Inbox (NotificationController.php:95-98)
{
  const withInbox: NotificationSettings = {
    ...withoutInbox,
    EmailOnNewAssignment: true,
    EmailOnAssignmentUpdated: true,
    EmailOnNoteAdded: false,
    EmailOnNoteMention: true,
    EmailOnStatusChange: false,
    SendDailyEmailReport: false,
  };

  const sentBack: UpdateNotificationParams = withInbox;

  void [withoutInbox, withInbox, sentBack];
}

// An update can send every key the settings have (NotificationController.php:167-182)
{
  expectTypeOf<keyof UpdateNotificationParams>().toEqualTypeOf<keyof NotificationSettings>();
  expectTypeOf<UpdateNotificationParams['EmailPostFailed']>().toEqualTypeOf<Flag | undefined>();
}

// Integration settings take the caller's own interface, and a boolean
{
  interface TrackingSettings {
    accountKey: string;
    trackSocialClicks: boolean;
  }
  const settings: TrackingSettings = { accountKey: 'ck-123', trackSocialClicks: false };
  const integration: CreateIntegrationParams = {
    type: 'cd',
    cnameId: '0CN000000000001',
    settings,
  };

  void integration;
}

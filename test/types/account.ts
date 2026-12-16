// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// Each fixture is what the API sends, assigned to the SDK type: a field the type lacks, a required
// field the API leaves out, or a value outside a union fails the typecheck.
import { expectTypeOf } from 'vitest';
import type {
  Cname,
  CreateIntegrationParams,
  Integration,
  IntegrationListItem,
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
import type { Flag, IntegrationType } from '../../src/types/common.js';
import type { Oktopost } from '../../src/client.js';

// Users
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
  PictureUrl: null,
  LastLogin: '',
  LastBoardLogin: '',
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

// Get adds the teams of a user in a team
{
  const fetched: User = {
    ...created,
    HasBrowserExtension: 1,
    Teams: [{ Id: '025000000000001', Name: 'EMEA' }],
  };

  void fetched;
}

// A list row names a custom role by its name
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
{
  const minimal: CreateUserParams = {
    firstName: 'Ann',
    lastName: 'Lee',
    email: 'ann@example.com',
    role: 'publisher',
  };
  const customRole: CreateUserParams = { ...minimal, role: '020000000000001', language: 'de' };
  // @ts-expect-error - owner is refused
  const owner: CreateUserParams = { ...minimal, role: 'owner' };
  // @ts-expect-error - approver is refused too
  const approver: CreateUserParams = { ...minimal, role: 'approver' };
  // @ts-expect-error - not a language of the app
  const klingon: UpdateUserParams = { language: 'tlh' };
  const languages: UserLanguage[] = ['de', 'en', 'es', 'fr', 'ja', 'nl', 'pt'];

  void [minimal, customRole, owner, approver, klingon, languages];
}

// Social profiles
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

// A list row has neither NetworkAccountId nor Teams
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

// includeIsAdvocateAttached adds a boolean to each list row
{
  const params: SocialProfileListParams = { includeIsAdvocateAttached: 1 };
  const attached: SocialProfile = { ...fetched, IsAdvocateAttached: false };

  expectTypeOf<SocialProfile['IsAdvocateAttached']>().toEqualTypeOf<boolean | undefined>();
  void [params, attached];
}

// Targeting presets
// A LinkedIn preset has null where it does not target, and names each place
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
// Get, create and update send the certificate fields; list rows do not
{
  const row: Cname = {
    Id: '0CN000000000001',
    Created: '2026-11-01 09:00:00',
    Modified: '2026-11-01 09:00:00',
    AccountId: '001000000000001',
    Name: 'go.example.com',
  };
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

// The Inbox keys come only with Inbox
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

// An update can send every key the settings have
{
  expectTypeOf<keyof UpdateNotificationParams>().toEqualTypeOf<keyof NotificationSettings>();
  expectTypeOf<UpdateNotificationParams['EmailPostFailed']>().toEqualTypeOf<Flag | undefined>();
}

// Integration settings and an action's payload take the caller's own interface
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
  // @ts-expect-error - the API creates no CRM integration
  const crm: CreateIntegrationParams = { type: 'salesforce', cnameId: '0CN000000000001' };
  interface LeadPayload {
    data: { LastName: string };
  }
  const createLead = (client: Oktopost, payload: LeadPayload) =>
    client.account.integrations.executeAction('014000000000001', 'lead.create', payload);

  expectTypeOf<Integration['Type']>().toEqualTypeOf<IntegrationType>();
  expectTypeOf<IntegrationListItem['Type']>().toEqualTypeOf<IntegrationType | 'slack'>();
  const slack = (client: Oktopost) => client.account.integrations.list({ type: 'slack' });
  // @ts-expect-error - listing this type does not make it creatable
  const invalid: CreateIntegrationParams = { type: 'slack', cnameId: '0CN000000000001' };
  void [integration, crm, createLead, slack, invalid];
}

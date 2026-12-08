import type { IntegrationType, PaginationParams, UserRole } from './common.js';

export interface User {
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

export interface UserListItem {
  Id: string;
  Name: string;
  Email: string;
  LastLogin: string;
  Role: UserRole;
  Timezone: string;
}

export interface UserListParams extends PaginationParams {
  q?: string;
}

export interface CreateUserParams {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: UserRole;
  timezone: string;
}

export interface UpdateUserParams {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  timezone?: string;
}

export interface Team {
  Id: string;
  Created: string;
  Modified: string;
  Name: string;
}

export interface CreateTeamParams {
  name: string;
}

export interface UpdateTeamParams {
  name: string;
}

export interface AddTeamEntitiesParams {
  teamIds: string;
}

export interface RemoveTeamEntitiesParams {
  teamIds: string;
}

export interface SocialProfile {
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

export interface SocialProfileListParams {
  network?: string;
  includeInvalid?: 0 | 1;
  _page?: number;
  /** Defaults to 25. */
  _count?: 25 | 50 | 100;
  /** By creation date, newest first by default (`created,0`); `created,1` is oldest first. */
  _order?: 'created' | 'created,0' | 'created,1';
}

export interface UpdateSocialProfileParams {
  displayName?: string;
  nativePostsEnabled?: 0 | 1;
}

export interface TargetingPreset {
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

export interface TargetingPresetListParams {
  /** 0 to 100000. */
  _page?: number;
  /** Results per page. Any integer from 1 to 100; defaults to 25. */
  _count?: number;
}

export interface Cname {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  Name: string;
}

export interface CreateCnameParams {
  cname: string;
}

export interface UpdateCnameParams {
  cname: string;
}

export interface CnameListParams {
  _page?: number;
  /** Any positive integer; defaults to 10. */
  _count?: number;
}

export interface ConversionTag {
  Id: string;
  Tag: string;
  Value: string;
  Status: 'active' | 'inactive';
  Conversions: number;
}

/**
 * `tag`, `value` or `status`, optionally followed by `,0` (descending) or `,1` (ascending); two of
 * them may be joined by `|`, for example `status,1|tag,1`. Without `_order` they come in no set order.
 */
export type ConversionTagOrder =
  | `${'tag' | 'value' | 'status'}${'' | ',0' | ',1'}`
  | `${'tag' | 'value' | 'status'}${'' | ',0' | ',1'}|${'tag' | 'value' | 'status'}${'' | ',0' | ',1'}`;

export interface ConversionTagListParams {
  _page?: number;
  /** Defaults to 20. */
  _count?: 20 | 25 | 50 | 100;
  _order?: ConversionTagOrder;
}

/** `deleted` integrations are left out of `account.integrations.list()`. */
export type IntegrationStatus = 'valid' | 'invalid' | 'not-verified' | 'deleted';

export type IntegrationState = 'enabled' | 'disabled';

/** An integration as `account.integrations.list()` and `listAll()` return it. */
export interface IntegrationListItem {
  Id: string;
  Created: string;
  Modified: string;
  Status: Exclude<IntegrationStatus, 'deleted'>;
  State: IntegrationState;
  AccountId: string;
  Type: IntegrationType;
  Version: number;
  /** The CNAME the integration is connected to; `null` when it has none. */
  CnameId: string | null;
  /** The type's settings, keyed by setting name, such as `AccountKey`. */
  SettingsData: Record<string, unknown>;
  /** The type's stored credentials; absent when the integration has none. */
  AuthData?: Record<string, unknown>;
}

/** An integration as `account.integrations.get()`, `create()` and `update()` return it. */
export interface Integration extends Omit<IntegrationListItem, 'Status'> {
  Status: IntegrationStatus;
  RemoteId: string | null;
  FilterCondition: string | null;
  Alias: string | null;
  /**
   * The social profiles and boards the integration may use. Only with `withAssets: 1`, and only for
   * an account that limits integrations to chosen profiles and boards.
   */
  Assets?: IntegrationAssets;
}

export interface IntegrationAssets {
  Credentials: Array<{
    Id: string;
    Name: string;
    DisplayName: string;
    Status: string;
    Network: string;
  }>;
  Boards: Array<{ Id: string; Name: string }>;
}

export interface IntegrationListParams {
  type?: IntegrationType;
  _page?: number;
  /** Defaults to 25. */
  _count?: 25 | 50 | 100;
  /** By creation date. Without `_order` they come in no set order. */
  _order?: 'created' | 'created,0' | 'created,1';
}

/**
 * Settings of an integration, sent each as its own parameter. The API reads each setting of the
 * integration's type under its name with a lowercase first letter, such as `accountKey` for the
 * ClickDimensions setting `AccountKey`, and ignores other names.
 *
 * Send a yes/no setting as `1` or `0`, not as a boolean: the API casts the text it receives to a
 * boolean, and the text `false` counts as yes. A list setting, such as the Salesforce
 * `SocialSignalBannedEmails` or `LeadSyncFields`, takes a list of strings or of objects. An empty
 * list sends nothing and leaves the setting as it was.
 */
export type IntegrationSettings = Record<
  string,
  string | number | string[] | Array<Record<string, string | number | string[]>>
>;

export interface CreateIntegrationParams {
  type: IntegrationType;
  /** The CNAME to connect the integration to; the API requires one. */
  cnameId: string;
  settings?: IntegrationSettings;
}

export interface UpdateIntegrationParams {
  /**
   * Defaults to the CNAME the integration is connected to. Required for an integration without one
   * (`CnameId` is `null`): without it the API answers 400.
   */
  cnameId?: string;
  state?: IntegrationState;
  settings?: IntegrationSettings;
}

/**
 * What an integration action returned, as its handler built it, such as the record a CRM created.
 * An empty result is `[]`.
 */
export type IntegrationActionResult = Record<string, unknown> | unknown[];

export interface NotificationSettings {
  EmailDaily: boolean;
  EmailWeekly: boolean;
  EmailCampaignComplete: boolean;
  EmailOnNewAssignment: boolean;
  EmailOnNoteAdded: boolean;
  EmailOnNoteMention: boolean;
  EmailOnStatusChange: boolean;
  SendDailyEmailReport: boolean;
}

export interface UpdateNotificationParams {
  EmailDaily?: 0 | 1;
  EmailWeekly?: 0 | 1;
  EmailCampaignComplete?: 0 | 1;
  EmailOnNewAssignment?: 0 | 1;
  EmailOnNoteAdded?: 0 | 1;
  EmailOnNoteMention?: 0 | 1;
  EmailOnStatusChange?: 0 | 1;
  SendDailyEmailReport?: 0 | 1;
}

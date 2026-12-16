import type {
  Flag,
  IntegrationType,
  PaginationParams,
  SocialNetwork,
  SortOrder,
  UserRole,
} from './common.js';

export interface User {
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
  /** `0000-00-00 00:00:00` for never, and `''` on a user the call has just created. */
  LastLogin: string;
  /** `0000-00-00 00:00:00` for never, and `''` on a user the call has just created. */
  LastBoardLogin: string;
  /** `''` on a user the call has just created. */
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
  /** The user's app language, such as `en` or `de`. */
  Language: string;
  /** Only from `get()`, and only when the user belongs to a team the API user can see. */
  Teams?: Array<{ Id: string; Name: string }>;
}

export interface UserListItem {
  Id: string;
  Name: string;
  Email: string;
  /** `0000-00-00 00:00:00` for never. */
  LastLogin: string;
  /**
   * A built-in role's id, such as `owner`, `admin`, `publisher`, `contributor` or `read`, or the
   * name of a custom role.
   */
  Role: string;
  Timezone: string;
  Language: string;
}

/**
 * `name` or `email`, optionally followed by `,0` (descending, the default) or `,1` (ascending).
 * Keys joined by `|` sort by each in turn, for example `name,1|email,1`; the type takes up to
 * three, the API any number. Without `_order` users come in no set order.
 */
export type UserOrder = SortOrder<'name' | 'email'>;

export interface UserListParams extends Omit<PaginationParams, '_order'> {
  /** Text in the user's name; the email is not searched. */
  q?: string | undefined;
  _order?: UserOrder | undefined;
}

export type UserLanguage = 'de' | 'en' | 'es' | 'fr' | 'ja' | 'nl' | 'pt';

export interface CreateUserParams {
  /** Up to 32 bytes. */
  firstName: string;
  /** Up to 32 bytes. */
  lastName: string;
  email: string;
  /** Up to 31 bytes. Without it the API sets a random one. */
  password?: string | undefined;
  /** A built-in role, or the id of a custom role (`020…`). `owner` and `approver` are refused. */
  role: UserRole | `020${string}`;
  /**
   * A current IANA time zone name, such as `America/New_York`: the API answers 400 for an old one,
   * such as the `Asia/Calcutta` that Node's `Intl` returns for India, and for `''`, and creates no
   * user.
   */
  timezone?: string | undefined;
  language?: UserLanguage | undefined;
}

/** `''` leaves the name, email and password as they were. */
export interface UpdateUserParams {
  /** Up to 32 bytes. */
  firstName?: string | undefined;
  /** Up to 32 bytes. */
  lastName?: string | undefined;
  email?: string | undefined;
  /** Up to 31 bytes. */
  password?: string | undefined;
  /**
   * A current IANA time zone name, such as `America/New_York`: the API answers 400 for an old one,
   * such as the `Asia/Calcutta` that Node's `Intl` returns for India, and for `''`, and saves
   * nothing of the call.
   */
  timezone?: string | undefined;
  language?: UserLanguage | undefined;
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

export interface CreateTeamEntitiesParams {
  /** Team ids separated by commas. */
  teamIds: string;
}

export interface DeleteTeamEntitiesParams {
  /** Team ids separated by commas. */
  teamIds: string;
}

export interface SocialProfile {
  /** The id that other methods and results call `credentialId` or `CredentialId`. */
  Id: string;
  Created: string;
  Name: string;
  DisplayName: string;
  /** `list()` returns `valid` ones, and `invalid` ones with `includeInvalid: 1`. */
  Status: 'valid' | 'invalid' | 'deleted';
  Network: SocialNetwork;
  ImageLink: string;
  NetworkUsername: string;
  NativePostsEnabled: number;
  /** The profile's id on its network. Not on the items of `list()`. */
  NetworkAccountId?: string;
  /**
   * Only from `get()`, `update()` and `delete()`, and only when the profile belongs to a team the
   * API user can see.
   */
  Teams?: Array<{ Id: string; Name: string }>;
  /**
   * Only from `list()` with `includeIsAdvocateAttached: 1`: whether one or more advocates have the
   * profile connected, validly or not.
   */
  IsAdvocateAttached?: boolean;
}

export interface SocialProfileListParams {
  /** One network, such as `LinkedIn`. */
  network?: string | undefined;
  includeInvalid?: Flag | undefined;
  /** Adds `IsAdvocateAttached` to each profile. Not in the API docs. */
  includeIsAdvocateAttached?: Flag | undefined;
  _page?: number | undefined;
  /** Defaults to 25. */
  _count?: 25 | 50 | 100 | undefined;
  /** By creation date, newest first by default (`created,0`); `created,1` is oldest first. */
  _order?: 'created' | 'created,0' | 'created,1' | undefined;
}

export interface UpdateSocialProfileParams {
  /** `''` leaves it as it was. */
  displayName?: string | undefined;
  /** `1` also loads the posts published on the network itself, as posts with `Source: 'Native'`. */
  nativePostsEnabled?: Flag | undefined;
}

export interface TargetingPreset {
  Id: string;
  CredentialId: string;
  AccountId: string;
  Name: string;
  /** Each list is `null` when the preset does not target by it. */
  CompanySize: string[] | null;
  Industry: string[] | null;
  Function: string[] | null;
  Seniority: string[] | null;
  Geography: Array<{ value: string; name: string }> | null;
  Language: string[] | null;
  /** Always `null`: presets exist only for LinkedIn pages. */
  Gender: string | null;
  /** `0` when the preset does not target by age. */
  MinAge: number;
  MaxAge: number;
  Education: number;
  /** Always `null`: presets exist only for LinkedIn pages. */
  Interests: Array<{ id: string; name: string }> | null;
}

export interface TargetingPresetListParams {
  /** 0 to 100000. */
  _page?: number | undefined;
  /** Results per page. Any integer from 1 to 100; defaults to 25. */
  _count?: number | undefined;
}

export interface Cname {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  Name: string;
  /** Not on the items of `list()`. */
  IsSecure?: boolean;
  /** Not on the items of `list()`. */
  NextGenerateDate?: string;
  /** Not on the items of `list()`. */
  CertificateState?: 'pending' | 'valid' | 'error';
  /** Not on the items of `list()`. */
  CertificateId?: string | null;
}

export interface CreateCnameParams {
  /**
   * A host name, such as `links.example.com`, whose DNS CNAME record already points to `okt.to`.
   */
  cname: string;
}

export interface UpdateCnameParams {
  /** A host name whose DNS CNAME record already points to `okt.to`. */
  cname: string;
}

export interface CnameListParams {
  _page?: number | undefined;
  /** Any positive integer; defaults to 10. */
  _count?: number | undefined;
}

export interface ConversionTag {
  Id: string;
  Tag: string;
  Value: string;
  Status: 'active' | 'inactive';
  /** Conversions in the last 7 days, not in total. */
  Conversions: number;
}

/**
 * `tag`, `value` or `status`, optionally followed by `,0` (descending, the default) or `,1`
 * (ascending). Keys joined by `|` sort by each in turn, for example `status,1|tag,1`; the type
 * takes up to three, the API any number. Without `_order` they come in no set order.
 */
export type ConversionTagOrder = SortOrder<'tag' | 'value' | 'status'>;

export interface ConversionTagListParams {
  _page?: number | undefined;
  /** Defaults to 20. */
  _count?: 20 | 25 | 50 | 100 | undefined;
  _order?: ConversionTagOrder | undefined;
}

/**
 * `account.integrations.list()` leaves out `deleted` integrations, and `get()` answers 404 for one.
 */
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
  /** Slack appears only in a list requested with `type: 'slack'`. */
  Type: IntegrationType | 'slack';
  Version: number;
  /** The CNAME the integration is connected to; `null` when it has none. */
  CnameId: string | null;
  /** The type's settings, keyed by setting name, such as `AccountKey`. */
  SettingsData: Record<string, unknown>;
  /**
   * What the integration stores about its connection, such as Salesforce's `InstanceUrl`; often
   * empty. Read it from `get()`: `list()` does not send the same.
   */
  AuthData?: Record<string, unknown>;
}

/** An integration as `account.integrations.get()`, `create()` and `update()` return it. */
export interface Integration extends Omit<IntegrationListItem, 'Status' | 'Type'> {
  Type: IntegrationType;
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

export interface IntegrationGetParams {
  /** Adds `Assets` on an account that limits integrations to chosen profiles and boards. */
  withAssets?: Flag | undefined;
}

export interface IntegrationListParams {
  /** The undocumented `'slack'` filter lists Slack integrations. The unfiltered list omits them. */
  type?: IntegrationListItem['Type'] | undefined;
  _page?: number | undefined;
  /** Defaults to 25. */
  _count?: 25 | 50 | 100 | undefined;
  /**
   * By creation date, newest first unless `,1` is added. Without `_order` they come in no set
   * order.
   */
  _order?: 'created' | 'created,0' | 'created,1' | undefined;
}

/**
 * Settings of an integration, sent each as its own parameter. The API reads each setting of the
 * integration's type under its name with a lowercase first letter, such as `accountKey` for the
 * ClickDimensions setting `AccountKey`, and ignores other names. A setting is a string, a number or
 * a boolean.
 */
export type IntegrationSettings = object;

export interface CreateIntegrationParams {
  /**
   * The types the API creates: it answers 400 for any other. Connect an integration of another
   * type, such as a CRM, in the Oktopost app.
   */
  type: 'cd' | 'ga' | 'facebook' | 'linkedinAds';
  /** The CNAME to connect the integration to; the API requires one. */
  cnameId: string;
  settings?: IntegrationSettings | undefined;
}

export interface UpdateIntegrationParams {
  /**
   * Defaults to the CNAME the integration is connected to. Required for an integration without one
   * (`CnameId` is `null`): without it the API answers 400.
   */
  cnameId?: string | undefined;
  state?: IntegrationState | undefined;
  settings?: IntegrationSettings | undefined;
}

/**
 * What an integration action returned, such as the record a CRM created. Its fields depend on the
 * action, and an empty result is `[]`.
 */
export type IntegrationActionResult = Record<string, unknown> | unknown[];

/**
 * The API user's email notifications. A notification the user cannot receive, such as an approval
 * email on an account without workflows, is `false`.
 */
export interface NotificationSettings {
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
  /** Only on an account with Inbox. */
  EmailOnNewAssignment?: boolean;
  /** Only on an account with Inbox. */
  EmailOnAssignmentUpdated?: boolean;
  /** Only on an account with Inbox. */
  EmailOnNoteAdded?: boolean;
  /** Only on an account with Inbox. */
  EmailOnNoteMention?: boolean;
  /** Only on an account with Inbox. */
  EmailOnStatusChange?: boolean;
  /** Only on an account with Inbox. */
  SendDailyEmailReport?: boolean;
}

/**
 * The API skips turning on a notification the user cannot receive, such as the Inbox ones on an
 * account without Inbox; turning one off is saved.
 */
export interface UpdateNotificationParams {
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

import type { BaseApiResponse } from './common.js';

export interface LeadProfile {
  Network: string;
  Url: string | null;
}

export interface LeadRemoteLink {
  /** `null` when the integration no longer exists. */
  IntegrationID: string | null;
  RemoteIdentifier: string | null;
  LinkedLeadId: string;
  IntegrationType: string;
}

export interface Lead {
  Id: string;
  ParentId: string | null;
  AccountId: string;
  Type: string;
  /** `''` when the lead has no email. */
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
  /**
   * Such as `new`, `saved`, `linked`, `ignored`, `dismissed`, `targeted`, `pending` or
   * `anonymous`.
   */
  Status: string;
  Profiles: LeadProfile[];
  /** Only when the lead is linked to a record in an integration. */
  RemoteLeads?: LeadRemoteLink[];
}

export interface LeadListParams {
  search?: string;
  _page?: number;
  _count?: number;
  all_leads?: boolean;
}

export interface LeadActivity {
  Id: string;
  ActivityDate: string;
  AccountId: string;
  /** The lead's id. */
  ContactId: string;
  Type: string;
  Network: string;
  ProfileId: string | null;
  PostlogId: string | null;
  Data: Record<string, unknown>;
}

export interface LeadActivityListParams {
  leadId?: string;
  /** 1 to 100; the API defaults to 25. */
  _count?: number;
  /** The `Next` of the previous page. */
  next?: string;
}

/** The API pages lead activities by the `Next` cursor and sends no `Total`. */
export interface LeadActivityListResponse extends BaseApiResponse {
  Items: LeadActivity[];
  /** Sent with every page that has items, the last one included: the list ends at an empty page. */
  Next?: string;
}

export interface ReplaceLeadLinkParams {
  integrationId: string;
  linkedRecordId: string;
  newLinkedRecordId: string;
}

import type { Flag } from './common.js';

export interface LeadProfile {
  Network: string;
  Url: string | null;
}

export interface LeadRemoteLink {
  IntegrationID: string;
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
  /** Such as `new`, `pending`, `linked`, `ignored` or `dismissed`, or `targeted` for a company. */
  Status: string;
  Profiles: LeadProfile[];
  /** Only when the lead is linked to a record in an integration. */
  RemoteLeads?: LeadRemoteLink[];
}

export interface LeadListParams {
  /** Text in the email when it contains `@` or is a host name, otherwise text in the name. */
  search?: string | undefined;
  _page?: number | undefined;
  /** 1 to 100; defaults to 25. */
  _count?: number | undefined;
  /** `true` adds the leads without an email; the list has only those with one otherwise. */
  all_leads?: Flag | undefined;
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
  leadId?: string | undefined;
  /** 1 to 100; the API defaults to 25. */
  _count?: number | undefined;
  /** The `Next` of the previous page. */
  next?: string | undefined;
}

/** The API pages lead activities by the `Next` cursor and sends no `Total`. */
export interface LeadActivityListResponse {
  Items: LeadActivity[];
  /** Sent with every page that has items, the last one included: the list ends at an empty page. */
  Next?: string;
}

export interface ReplaceLeadLinkParams {
  integrationId: string;
  /** The CRM's id of the record the lead is linked to now, not an Oktopost id. */
  linkedRecordId: string;
  /** The CRM's id of the record to link the lead to, not an Oktopost id. */
  newLinkedRecordId: string;
}

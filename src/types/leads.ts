import type { BaseApiResponse } from './common.js';

export interface LeadProfile {
  Network: string;
  Url: string;
}

export interface LeadRemoteLink {
  IntegrationID: string;
  RemoteIdentifier: string;
  LinkedLeadId: string;
  IntegrationType: string;
}

export interface Lead {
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
  LeadId: string;
  Type: string;
  Network: string;
  ProfileId: string;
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

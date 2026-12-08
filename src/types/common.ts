/**
 * The `Errors` of a failed response, as the API sent it. Most failures send groups of messages
 * keyed by type, `{ Post: { License: '…' } }`. Some endpoints send one message per key,
 * `{ Error: '…' }`, a list, `['…']`, or a list under a key, `{ Errors: ['…'] }`.
 */
export type OktopostApiErrors = Record<string, string | string[] | Record<string, string>> | string[];

/**
 * The `Codes` of a failed response: the numeric code of each message in `Errors`, keyed the same
 * way. Most codes are -1; some name a case, such as 30004 for `Post.License`.
 */
export type OktopostApiCodes = Record<string, Record<string, number>>;

export interface BaseApiResponse {
  Result: boolean;
  Errors?: OktopostApiErrors;
}

export type SingleApiResponse<K extends string, T> = BaseApiResponse & {
  [P in K]: T;
};

export interface PaginatedApiResponse<T> extends BaseApiResponse {
  Items: T[];
  Total: number;
}

export interface PaginationParams {
  _page?: number;
  _count?: 25 | 50 | 100;
  _order?: string;
}

/**
 * `_order` of a list the API sorts in a database query: one of the list's `Key`s, optionally
 * followed by `,0` (descending) or `,1` (ascending), or up to three of them joined by `|`, which
 * sort by each in turn, such as `name,1|email,1`. The API answers 400 for a key the list does not
 * sort by, and takes any number of keys; a fourth needs a cast.
 */
export type SortOrder<Key extends string> =
  | `${Key}${'' | ',0' | ',1'}`
  | `${Key}${'' | ',0' | ',1'}|${Key}${'' | ',0' | ',1'}`
  | `${Key}${'' | ',0' | ',1'}|${Key}${'' | ',0' | ',1'}|${Key}${'' | ',0' | ',1'}`;

export interface MeResponse extends BaseApiResponse {
  User: {
    Id: string;
    Name: string;
    Email: string;
    LastLogin: string;
  };
  Account: {
    Id: string;
    Name: string;
  };
}

export type Network =
  | 'Twitter'
  | 'LinkedIn'
  | 'Facebook'
  | 'Instagram'
  | 'YouTube'
  | 'Youtube'
  | 'WeChat'
  | 'Xing'
  | 'TikTok'
  | 'Threads'
  | 'Bluesky'
  | 'WhatsApp';

export type CampaignStatus = 'active' | 'paused' | 'archived' | 'complete';

export type PostStatus =
  | 'pending'
  | 'inqueue'
  | 'inqueue-draft'
  | 'draft'
  | 'complete'
  | 'incomplete'
  | 'error'
  | 'running'
  | 'deleted';

export type PostSource =
  | 'UI'
  | 'API'
  | 'Autoposter'
  | 'Bookmarklet'
  | 'Board'
  | 'Embedded'
  | 'Native';

export type UserRole = 'admin' | 'publisher' | 'contributor' | 'read';

export type MediaType = 'Image' | 'Video' | 'ImageUrl' | 'PDF' | 'Audio';

export type UploadStatus = 'pending' | 'failed' | 'complete';

/**
 * The integration types the API serves: `cd` is ClickDimensions and `ga` Google Analytics. Others
 * that an account may have, such as Proofpoint, are left out of `account.integrations` and refused
 * as a `type`.
 */
export type IntegrationType =
  | 'cd'
  | 'pardot'
  | 'hubspot'
  | 'ga'
  | 'facebook'
  | 'linkedinAds'
  | 'salesforce'
  | 'marketo';

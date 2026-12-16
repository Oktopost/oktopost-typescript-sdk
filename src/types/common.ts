/**
 * The `Errors` of a failed response, as the API sent it. Most failures send groups of messages
 * keyed by type, `{ Post: { License: '…' } }`. Some endpoints send one message per key,
 * `{ Error: '…' }`, a list, `['…']`, or a list under a key, `{ Errors: ['…'] }`.
 */
export type OktopostApiErrors =
  | Record<string, string | string[] | Record<string, string>>
  | string[];

/**
 * The `Codes` of a failed response: the numeric code of each message in `Errors`, keyed the same
 * way. Most codes are -1; some name a case, such as 30004 for `Post.License`.
 */
export type OktopostApiCodes = Record<string, Record<string, number>>;

/**
 * One page of a list, as the API sends it: `Items`, the page's items, and `Total`, how many the
 * whole list holds. Some lists add their own fields, such as `TotalUnfiltered` on dashboards.
 */
export interface Page<T> {
  Items: T[];
  Total: number;
}

export interface PaginationParams {
  /** Zero-based: `0` is the first page. */
  _page?: number | undefined;
  _count?: 25 | 50 | 100 | undefined;
  /**
   * A key the list sorts by, optionally followed by `,0` (descending, the default) or `,1`
   * (ascending).
   */
  _order?: string | undefined;
}

/**
 * `_order` of a list that can sort by several keys: one of the list's `Key`s, optionally followed
 * by `,0` (descending, the default) or `,1` (ascending), or up to three of them joined by `|`,
 * which sort by each in turn, such as `name,1|email,1`. The API answers 400 for a key the list
 * does not sort by, but see `ExportOrder`, and takes any number of keys; a fourth needs a cast.
 */
export type SortOrder<Key extends string> =
  | `${Key}${'' | ',0' | ',1'}`
  | `${Key}${'' | ',0' | ',1'}|${Key}${'' | ',0' | ',1'}`
  | `${Key}${'' | ',0' | ',1'}|${Key}${'' | ',0' | ',1'}|${Key}${'' | ',0' | ',1'}`;

export interface MeResponse {
  User: {
    Id: string;
    Name: string;
    Email: string;
    /** `0000-00-00 00:00:00` for never. */
    LastLogin: string;
  };
  Account: {
    Id: string;
    Name: string;
  };
}

/**
 * A yes/no parameter. In a query string or a form body the client sends `true` as `1` and `false`
 * as `0`.
 */
export type Flag = boolean | 0 | 1;

/** A network as the API writes it, such as `Youtube`. */
export type SocialNetwork =
  | 'Twitter'
  | 'LinkedIn'
  | 'Facebook'
  | 'Instagram'
  | 'Youtube'
  | 'WeChat'
  | 'Xing'
  | 'TikTok'
  | 'Threads'
  | 'Bluesky'
  | 'WhatsApp';

/** A network to send to the API, which also takes `YouTube`. */
export type Network = SocialNetwork | 'YouTube';

export type CampaignStatus = 'active' | 'paused' | 'archived' | 'complete';

/**
 * `inqueue` waits for a slot of its queue. `draft` and `inqueue-draft` are not sent; an approval
 * turns them into `pending` and `inqueue`. `incomplete`: some of its profiles failed. `error`: all
 * of them did, or the post was not approved in time.
 */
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

/** `cd` is ClickDimensions and `ga` is Google Analytics. */
export type IntegrationType =
  | 'cd'
  | 'pardot'
  | 'hubspot'
  | 'ga'
  | 'facebook'
  | 'linkedinAds'
  | 'salesforce'
  | 'marketo'
  | 'proofpoint';

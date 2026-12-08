/** A webhook as `events.webhooks.get()`, `create()` and `update()` return it. */
export interface WebhookConfig {
  Id: string;
  /** HTML-escaped: the API stores `name` through `htmlentities()`, so `R&D` reads `R&amp;D`. */
  Name: string;
  /** HTML-escaped, as `Name` is. */
  Description: string;
  Event: string;
  Url: string;
  /** The MD5 hash of `Url`. */
  UrlHash: string;
  IsEnabled: boolean;
  /** The key Oktopost signs each delivery with (`X-Oktopost-Secret`). */
  Secret: string;
  AccountId: string;
  CreatedBy: string;
  Created: string;
  Modified: string;
  /** The far-future date the API keeps for a webhook that is not deleted. */
  Deleted: string;
}

/** A webhook as `events.webhooks.list()` and `listAll()` return it. */
export interface WebhookConfigListItem {
  Id: string;
  /** HTML-escaped, as `WebhookConfig.Name` is. */
  Name: string;
  /** HTML-escaped, as `WebhookConfig.Name` is. */
  Description: string;
  Event: string;
  Url: string;
  /** When a payload was last sent, or `'-'` when none was, and always `'-'` in a lookup by `url`. */
  LastExecutionDate: string;
  IsEnabled: 0 | 1;
  /** The key Oktopost signs each delivery with (`X-Oktopost-Secret`). */
  Secret: string;
  Created: string;
  Modified: string;
}

/**
 * `name`, `description`, `lastExecutionDate`, `isEnabled`, `created` or `modified`, optionally
 * followed by `,0` (descending) or `,1` (ascending). Keys joined by `|` sort by each in turn, for
 * example `isEnabled,0|name,1`; the type takes up to three, the API any number. Defaults to
 * `created,0`, newest first.
 */
export type WebhookOrder =
  | `${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}`
  | `${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}|${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}`
  | `${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}|${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}|${'name' | 'description' | 'lastExecutionDate' | 'isEnabled' | 'created' | 'modified'}${'' | ',0' | ',1'}`;

export interface WebhookConfigListParams {
  event?: string;
  /** Webhooks whose name contains this text. Ignored when `url` is given. */
  name?: string;
  /**
   * Finds the webhooks at exactly this URL, hidden ones (`isHidden: 1`) included, which the list
   * otherwise leaves out: with `event`, the one webhook for that event, if any; without it, every
   * webhook at the URL. The lookup is not paged and ignores `name`, `_page`, `_count` and
   * `_order`. An unknown `event` fails with a 400.
   */
  url?: string;
  _order?: WebhookOrder;
  _page?: number;
  _count?: 20 | 25 | 50 | 100;
}

export interface CreateWebhookConfigParams {
  event: string;
  name: string;
  url: string;
  description?: string;
  isEnabled?: 0 | 1;
  /** A hidden webhook is left out of `list()` (but not of a lookup by `url`) and the Oktopost app. */
  isHidden?: 0 | 1;
}

export interface UpdateWebhookConfigParams {
  event?: string;
  name?: string;
  url?: string;
  description?: string;
  isEnabled?: 0 | 1;
}

export interface WebhookLogEntry {
  Id: string;
  WebhookPayloadId: string;
  WebhookRequestId: string;
  Created: string;
  ResponseCode: number;
  ExecutionTime: number;
  /** The error of the delivery, such as a timeout; `null` when there was none. */
  Error: string | null;
  /**
   * The payload as the JSON text Oktopost stored and sent: one element of a delivery's array.
   * Read it with `JSON.parse(entry.Payload)`.
   */
  Payload: string;
}

/**
 * `id` (the payload's id), `created`, `responseCode` or `executionTime`, optionally followed by
 * `,0` (descending) or `,1` (ascending). Keys joined by `|` sort by each in turn, for example
 * `created,0|id,0`; the type takes up to three, the API any number. Defaults to `created,0`, newest
 * first.
 */
export type WebhookLogOrder =
  | `${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}`
  | `${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}|${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}`
  | `${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}|${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}|${'id' | 'created' | 'responseCode' | 'executionTime'}${'' | ',0' | ',1'}`;

export interface WebhookLogListParams {
  _page?: number;
  /** Defaults to 25. */
  _count?: 20 | 25 | 50 | 100;
  _order?: WebhookLogOrder;
}

/** What `events.webhookEvents.get()` returns: a made-up payload of the event, not a real one. */
export interface WebhookEventSample {
  Event: string;
  /**
   * A payload as a delivery of this event carries it, with dummy values. For `newInboxItem`,
   * `newNoteOnInboxItem`, `newInboxItemAssignment`, `inboxItemStatusChange`, `inboxItemTagChange`,
   * `inboxItemReplied` and `newCommentOnInboxItem` it is a list with one payload per kind of inbox
   * item, whose fields differ.
   */
  Sample: Record<string, unknown> | Array<Record<string, unknown>>;
}

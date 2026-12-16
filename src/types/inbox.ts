import type { PaginationParams, SortOrder } from './common.js';

export interface Comment {
  ProfileName: string;
  Date: string;
  CommentText: string;
  CommentId: string;
  ActivityId: string;
  Network: string;
  PostlogId: string;
}

/**
 * The API returns at most 100 comments per call, newest first. For older ones, pass `beforeDate`
 * (`YYYY-MM-DD HH:MM:SS`) and `beforeActivityId` of the oldest comment received: the API ignores
 * either one alone. A call can return fewer than 100 while older comments remain.
 */
export type CommentListParams = { network?: string | undefined } & (
  | { beforeDate: string; beforeActivityId: string }
  | { beforeDate?: undefined; beforeActivityId?: undefined }
);

/**
 * Use this cursor only for X (Twitter) posts. For a post on any other network only the first page
 * (the newest 100 comments) is reliable.
 *
 * For an X post a call returns up to 200 comments: up to 100 replies to the post and up to 100
 * replies to those replies, in no guaranteed date order. For older ones, pass `beforeDate`
 * (`YYYY-MM-DD HH:MM:SS`) and `beforeCommentId` of the oldest comment received: the API ignores
 * either one alone.
 */
export interface CommentsByPostlogParams {
  beforeDate: string;
  beforeCommentId: string;
}

export type ConversationItemType = 'Conversation' | 'Post' | 'Mention' | 'Reply';

export type ConversationStatus = 'open' | 'closed';

/** A tag on a conversation. */
export interface ConversationTagRef {
  Id: string;
  Created: string;
  Modified: string;
  InboxId: string;
  /** The tag's text. */
  Value: string;
}

/** A note on a conversation: what `addNote()` returns, and a conversation's `LastNote`. */
export interface ConversationNote {
  Id: string;
  Created: string;
  /** The id of the user who wrote it. */
  CreatedBy: string;
  IsVisible: boolean;
  ItemId: string;
  ObjectType: 'Note';
  Data: {
    Id: string;
    Created: string;
    Modified: string;
    AuditTrailId: string;
    /** The text of the note. */
    Message: string;
    AdditionalData: {
      Mentions: Array<{ id: string; indices: { start: number; length: number } | null }>;
    };
    IsDeleted: boolean;
  };
}

export interface Conversation {
  Id: string;
  Created: string;
  Modified: string;
  EventDate: string;
  InboxId: string;
  /**
   * `deleted` and `placeholder` only from `get()`: `list()` leaves those conversations out.
   */
  Status: ConversationStatus | 'deleted' | 'placeholder';
  Network: string;
  Source: 'sdb' | 'streams';
  SourceId: string;
  ItemType: ConversationItemType;
  CredentialId: string | null;
  AnswerableCredentialId: string | null;
  /** `null` when the conversation is not assigned. */
  AssigneeId: string | null;
  OrderValue: string;
  IsManuallyCreated: boolean;
  IsAdvocateInvolved: boolean;
  Assignment: {
    Id: string;
    Created: string;
    Modified: string;
    ItemId: string;
    AssigneeId: string;
    IsSeen: boolean;
  } | null;
  /** The conversation's content, shaped by `ItemType`, such as the comment and its post. */
  Data: Record<string, unknown> | null;
  LastNote: ConversationNote | null;
  /** Whether the API user has seen it. Always `false` from `get()`. */
  IsSeen: boolean;
  Tags: ConversationTagRef[];
  /** Only for Instagram items other than private conversations. */
  Permalink: string | null;
  /**
   * Oktopost's own id, not the network's, of the profile that wrote it; for a `Post` or a `Reply`,
   * the account's profile. It is not a `SocialProfile.Id`.
   */
  ItemAuthor: string | null;
  Language: string | null;
}

/**
 * The conversation as the network holds it, shaped by its kind: the comment threads of a post, the
 * messages of a private conversation, or a public Twitter conversation.
 */
export type ConversationTimelineContent =
  | { TotalCount: number; Replies: Record<string, unknown>[]; Profiles: Record<string, unknown>[] }
  | { Messages: Record<string, unknown>[] }
  | { Conversation: Record<string, unknown> | null };

/** A note, share, like or LinkedIn topics change recorded on a conversation. */
export interface ConversationTimelineEvent {
  Id: string;
  Created: string;
  CreatedBy: string;
  IsVisible: boolean;
  ItemId: string;
  ObjectType: 'Note' | 'Share' | 'Like' | 'LinkedInTopics';
  /** The event's own fields, which depend on `ObjectType`. */
  Data: Record<string, unknown> | null;
}

export interface ConversationTimeline {
  /** Empty `Replies` or `Messages`, or a `null` `Conversation`, when the API holds no content. */
  Content: ConversationTimelineContent;
  AuditTrail: ConversationTimelineEvent[];
}

export interface ConversationAssignment {
  /** The conversations now assigned. */
  Ids: string[];
  AssigneeId: string;
}

export interface ConversationListParams {
  /** Values of `ConversationItemType`, separated by commas. */
  type?: string | undefined;
  /** `open`, `closed` or both, separated by a comma. Both by default. */
  status?: string | undefined;
  /** Networks, separated by commas. */
  network?: string | undefined;
  /**
   * ISO 639 language codes, separated by commas, such as `en,de`; `und` for conversations with no
   * detected language.
   */
  language?: string | undefined;
  /** User ids, separated by commas. */
  assignee_id?: string | undefined;
  /** The ids of conversation tags, separated by commas, not their texts. */
  tag?: string | undefined;
  /**
   * With it, `Total` can be lower than the number of matches, and fewer than `_count` of them can
   * come back.
   */
  q?: string | undefined;
  /**
   * Defaults to 25. The API takes no page or cursor, so this is all of the list a call can reach.
   */
  _count?: number | undefined;
}

export interface ConversationTimelineParams {
  /**
   * Leave it out: it does not page the timeline, and with a value the answer can miss the newest
   * entries.
   */
  last_loaded_id?: string | undefined;
}

export interface AssignConversationParams {
  assignee_id: string;
  /** Also added to the notes of the conversation. */
  note?: string | undefined;
}

export interface ReplyConversationParams {
  message: string;
  /** The social profile that replies; defaults to the one that can answer the conversation. */
  credential_id?: string | undefined;
  /**
   * The id of a comment in the timeline, to reply to it instead of the post. Not used on Twitter or
   * in private conversations.
   */
  parent_comment_id?: string | undefined;
  /** Leave it out: replies through the API go out as text only. */
  media?: readonly unknown[] | undefined;
}

export interface CreateSalesforceCaseParams {
  integration_id: string;
  /** The Salesforce id of the owner, not an Oktopost id. */
  case_owner?: string | undefined;
  /** The Salesforce id of the contact, not an Oktopost id. */
  contact_id?: string | undefined;
  case_description?: string | undefined;
}

export interface ConversationTag {
  Id: string;
  Created: string;
  Modified: string;
  /** Not on the items of `list()`. */
  InboxId?: string;
  Value: string;
}

/** The page sizes the conversation tag list accepts: the API caps it at 20. */
export type ConversationTagPageSize =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20;

/**
 * `created` or `tag`, optionally followed by `,0` (descending, the default) or `,1` (ascending).
 * Keys joined by `|` sort by each in turn, for example `created,0|tag,1`; the type takes up to
 * three, the API any number.
 */
export type ConversationTagOrder = SortOrder<'created' | 'tag'>;

export interface ConversationTagListParams {
  /** Matches tags whose text contains this string. */
  q?: string | undefined;
  _page?: number | undefined;
  /** Defaults to 20, because the API's own default of 25 is above its cap. */
  _count?: ConversationTagPageSize | undefined;
  _order?: ConversationTagOrder | undefined;
}

export interface UpdateConversationTagParams {
  /** Up to 64 bytes. */
  tag: string;
}

export type CannedResponseVisibility = 'shared' | 'private';

export interface CannedResponseAuthor {
  Id: string;
  Name: string;
  Email: string;
}

export interface CannedResponse {
  ID: string;
  AccountID: string;
  Name: string;
  Content: string;
  Visibility: CannedResponseVisibility;
  Created: string;
  Modified: string;
  /** When its name or content last changed. */
  EditDate: string;
  /** A far-future date: the API returns only canned responses that are not deleted. */
  Deleted: string;
  CreatedBy: CannedResponseAuthor;
  /** `null` until it is edited. */
  ModifiedBy: CannedResponseAuthor | null;
}

export interface CannedResponseListParams extends Omit<PaginationParams, '_count' | '_order'> {
  /** Any positive integer; defaults to 25. */
  _count?: number | undefined;
  /**
   * `created`, `updated`, `createdBy`, `name` or `privacy`, optionally followed by `,0`
   * (descending, the default) or `,1` (ascending). The API sorts by `created` for another key.
   */
  _order?:
    | `${'created' | 'updated' | 'createdBy' | 'name' | 'privacy'}${'' | ',0' | ',1'}`
    | undefined;
  /** Text in the name or the content. */
  q?: string | undefined;
}

export interface CreateCannedResponseParams {
  /** Up to 64 bytes. A name already in use is a 409. */
  name: string;
  content: string;
  /** Defaults to `shared`. */
  visibility?: CannedResponseVisibility | undefined;
}

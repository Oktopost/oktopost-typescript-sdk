import type { PaginationParams } from './common.js';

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
 * either one alone.
 */
export type CommentListParams = { network?: string } & (
  | { beforeDate: string; beforeActivityId: string }
  | { beforeDate?: never; beforeActivityId?: never }
);

/**
 * The API applies this cursor only to X (Twitter) posts. For a post on any other network it swaps
 * the date and the comment ID, so only the first page (the newest 100 comments) is reliable: the
 * next call comes back empty or wrong.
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
  /** The id of the network profile that wrote it. */
  ItemAuthor: string | null;
  Language: string | null;
}

/** @deprecated The API never sent this shape: `addNote()` returns a `ConversationNote`. */
export interface ConversationTimelineEntry {
  Id: string;
  Type: string;
  Created: string;
  Content: string;
  CreatedBy?: string;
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
  /** `null` when the API returns no content for this page of the timeline. */
  Content: ConversationTimelineContent | null;
  AuditTrail: ConversationTimelineEvent[];
}

export interface ConversationAssignment {
  /** The conversations now assigned. */
  Ids: string[];
  AssigneeId: string;
}

export interface ConversationListParams {
  type?: string;
  status?: string;
  network?: string;
  /**
   * ISO 639 language codes separated by commas, such as `en,de`; `und` for conversations with no
   * detected language. An unknown code is a 400.
   */
  language?: string;
  assignee_id?: string;
  tag?: string;
  q?: string;
  _count?: number;
}

export interface ConversationListResponse {
  Items: Conversation[];
  Total: number;
}

export interface ConversationTimelineParams {
  last_loaded_id?: string;
}

export interface AssignConversationParams {
  assignee_id: string;
  note?: string;
}

export interface ReplyConversationParams {
  message: string;
  credential_id?: string;
  parent_comment_id?: string;
  media?: unknown[];
}

export interface CreateSalesforceCaseParams {
  integration_id: string;
  case_owner?: string;
  contact_id?: string;
  case_description?: string;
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
 * `created` or `tag`, optionally followed by `,0` (descending) or `,1` (ascending). Keys joined by
 * `|` sort by each in turn, for example `created,0|tag,1`; the type takes up to three, the API any
 * number.
 */
export type ConversationTagOrder =
  | `${'created' | 'tag'}${'' | ',0' | ',1'}`
  | `${'created' | 'tag'}${'' | ',0' | ',1'}|${'created' | 'tag'}${'' | ',0' | ',1'}`
  | `${'created' | 'tag'}${'' | ',0' | ',1'}|${'created' | 'tag'}${'' | ',0' | ',1'}|${'created' | 'tag'}${'' | ',0' | ',1'}`;

export interface ConversationTagListParams {
  /** Matches tags whose text contains this string, up to 255 characters. */
  q?: string;
  _page?: number;
  /** Defaults to 20, because the API's own default of 25 is above its cap. */
  _count?: ConversationTagPageSize;
  _order?: ConversationTagOrder;
}

export interface UpdateConversationTagParams {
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
  /** When its name, content or visibility last changed. */
  EditDate: string;
  /** A far-future date: the API returns only canned responses that are not deleted. */
  Deleted: string;
  CreatedBy: CannedResponseAuthor;
  /** `null` until it is edited. */
  ModifiedBy: CannedResponseAuthor | null;
}

export interface CannedResponseListParams extends Omit<PaginationParams, '_count' | '_order'> {
  /** Any positive integer; defaults to 25. */
  _count?: number;
  /**
   * `created`, `updated`, `createdBy`, `name` or `privacy`, optionally followed by `,0`
   * (descending, the default) or `,1` (ascending). The API sorts by `created` for another key.
   */
  _order?: `${'created' | 'updated' | 'createdBy' | 'name' | 'privacy'}${'' | ',0' | ',1'}`;
  q?: string;
}

export interface CreateCannedResponseParams {
  name: string;
  content: string;
  visibility?: CannedResponseVisibility;
}

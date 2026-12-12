export type DeprecatedWebhookEventType =
  | 'newConversation'
  | 'conversationUpdated'
  | 'conversationStatusUpdated'
  | 'newNoteOnConversation'
  | 'newAssignment';
declare class OktopostError extends Error {
  readonly statusCode?: number;
  readonly requestId?: string;
  constructor(message: string, statusCode?: number, options?: OktopostErrorOptions);
}
interface OktopostErrorOptions {
  cause?: unknown;
  requestId?: string | undefined;
}
export declare class OktopostWebhookSignatureError extends OktopostError {
  constructor(message: string);
}
export type WebhookEventType =
  | 'newAdvocacyMessage'
  | 'newAdvocacyStory'
  | 'newAdvocacyTopic'
  | 'postCreated'
  | 'postModified'
  | 'postDeleted'
  | 'postSent'
  | 'nativePostAdded'
  | 'newClick'
  | 'newInboxItem'
  | 'newCommentOnInboxItem'
  | 'newDirectMessageOnInboxItem'
  | 'inboxItemReplied'
  | 'newNoteOnInboxItem'
  | 'newInboxItemAssignment'
  | 'inboxItemStatusChange'
  | 'inboxItemTagChange'
  | 'newLead'
  | 'newLeadActivity'
  | 'newConversion'
  | 'newApprovalItem'
  | 'approvalItemApproved'
  | 'approvalItemRejected'
  | 'newCampaign'
  | DeprecatedWebhookEventType;
export declare function constructEvents<T = Record<string, unknown>>(
  rawBody: string | Uint8Array,
  signature: string | string[] | null | undefined,
  secret: string,
): T[];
export declare function verifyWebhookSignature(
  rawBody: string | Uint8Array,
  signature: string | string[] | null | undefined,
  secret: string,
): boolean;

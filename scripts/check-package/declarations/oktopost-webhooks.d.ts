export interface WebhookEvent<T = unknown> {
  event: WebhookEventType;
  timestamp: number;
  webhookId: string;
  data: T;
}
export type WebhookEventType =
  | 'newAdvocacyMessage'
  | 'newAdvocacyStory'
  | 'newAdvocacyTopic'
  | 'postCreated'
  | 'postModified'
  | 'postDeleted'
  | 'postSent'
  | 'newInboxItem'
  | 'newCommentOnInboxItem'
  | 'newDirectMessageOnInboxItem'
  | 'inboxItemReplied'
  | 'newNoteOnInboxItem'
  | 'newInboxItemAssignment'
  | 'inboxItemStatusChange'
  | 'inboxItemTagChange'
  | 'newConversation'
  | 'conversationUpdated'
  | 'conversationStatusUpdated'
  | 'newNoteOnConversation'
  | 'newAssignment'
  | 'newLead'
  | 'newLeadActivity'
  | 'newConversion'
  | 'newApprovalItem'
  | 'approvalItemApproved'
  | 'approvalItemRejected'
  | 'newCampaign';
export declare function constructEvent<T = unknown>(
  rawBody: string | Buffer,
  signature: string,
  secret: string,
): WebhookEvent<T>;
export declare function verifyWebhookSignature(
  payload: string | Buffer,
  signature: string,
  secret: string,
): boolean;

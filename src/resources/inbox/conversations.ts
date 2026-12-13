import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { toPage, unwrap } from '../../http/unwrap.js';
import type { Page } from '../../types/common.js';
import type {
  AssignConversationParams,
  Conversation,
  ConversationAssignment,
  ConversationListParams,
  ConversationNote,
  ConversationStatus,
  ConversationTagRef,
  ConversationTimeline,
  ConversationTimelineParams,
  CreateSalesforceCaseParams,
  ReplyConversationParams,
} from '../../types/inbox.js';

export class ConversationsResource extends BaseResource {
  async list(params?: ConversationListParams, options?: CallOptions): Promise<Page<Conversation>> {
    const response = await this.send<{ Conversations: Page<Conversation> }>(
      'GET',
      path`/conversation`,
      { query: params },
      options,
    );
    const { Items, Total } = toPage({ ...response, body: unwrap(response, 'Conversations') });
    return { Items, Total };
  }

  async get(id: string, options?: CallOptions): Promise<Conversation> {
    return this.field<{ Conversation: Conversation }>(
      'GET',
      path`/conversation/${id}`,
      'Conversation',
      undefined,
      options,
    );
  }

  async updateStatus(id: string, status: ConversationStatus, options?: CallOptions): Promise<void> {
    await this.send('POST', path`/conversation/${id}`, { body: { status } }, options);
  }

  /**
   * Only the newest part: up to 25 messages, or 10 comment threads, and the events since the oldest
   * of them. The API has no way to read older ones.
   */
  async getTimeline(
    id: string,
    params?: ConversationTimelineParams,
    options?: CallOptions,
  ): Promise<ConversationTimeline> {
    return this.field<{ Timeline: ConversationTimeline }>(
      'GET',
      path`/conversation/${id}/timeline`,
      'Timeline',
      { query: params },
      options,
    );
  }

  async assign(
    id: string,
    params: AssignConversationParams,
    options?: CallOptions,
  ): Promise<ConversationAssignment> {
    return this.field<{ Assignment: ConversationAssignment }>(
      'POST',
      path`/conversation/${id}/assign`,
      'Assignment',
      { body: params },
      options,
    );
  }

  async addNote(id: string, note: string, options?: CallOptions): Promise<ConversationNote> {
    return this.field<{ Note: ConversationNote }>(
      'POST',
      path`/conversation/${id}/note`,
      'Note',
      { body: { note } },
      options,
    );
  }

  /**
   * Replaces all the tags of the conversation; `[]` removes them. Takes the texts of the tags, not
   * their ids, and creates the tags the account does not have. Write a tag the account has in its
   * exact case, and no tag twice, in any case: otherwise the call can fail with a 500 and change
   * nothing.
   */
  async updateTags(
    id: string,
    tags: readonly string[],
    options?: CallOptions,
  ): Promise<ConversationTagRef[]> {
    return this.field<{ Tags: ConversationTagRef[] }>(
      'POST',
      path`/conversation/${id}/tag`,
      'Tags',
      { body: { tags } },
      options,
    );
  }

  /**
   * Only to an open conversation. In private conversations it works only on Facebook, LinkedIn and
   * Twitter. Also assigns the conversation to the API user, in place of its current assignee.
   */
  async reply(id: string, params: ReplyConversationParams, options?: CallOptions): Promise<void> {
    await this.send('POST', path`/conversation/${id}/reply`, { body: params }, options);
  }

  async createSalesforceCase(
    id: string,
    params: CreateSalesforceCaseParams,
    options?: CallOptions,
  ): Promise<void> {
    await this.send('POST', path`/conversation/${id}/create-case`, { body: params }, options);
  }
}

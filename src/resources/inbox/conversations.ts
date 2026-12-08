import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse } from '../../types/common.js';
import type {
  AssignConversationParams,
  Conversation,
  ConversationAssignment,
  ConversationListParams,
  ConversationListResponse,
  ConversationStatus,
  ConversationTagRef,
  ConversationTimeline,
  ConversationTimelineEntry,
  ConversationTimelineParams,
  CreateSalesforceCaseParams,
  ReplyConversationParams,
} from '../../types/inbox.js';

export class ConversationsResource extends BaseResource {
  async list(
    params?: ConversationListParams,
    options?: CallOptions,
  ): Promise<ConversationListResponse> {
    const conversations = await this.field<{
      Conversations: { Total: number; Items: Conversation[] };
    }>('GET', path`/conversation`, 'Conversations', { query: params }, options);
    return {
      Items: conversations.Items,
      Total: conversations.Total,
    };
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

  async updateStatus(
    id: string,
    status: ConversationStatus,
    options?: CallOptions,
  ): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'POST',
      path`/conversation/${id}`,
      { body: { status } },
      options,
    );
  }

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

  async addNote(
    id: string,
    note: string,
    options?: CallOptions,
  ): Promise<ConversationTimelineEntry> {
    return this.field<{ Note: ConversationTimelineEntry }>(
      'POST',
      path`/conversation/${id}/note`,
      'Note',
      { body: { note } },
      options,
    );
  }

  async updateTags(
    id: string,
    tags: string[],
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

  async reply(
    id: string,
    params: ReplyConversationParams,
    options?: CallOptions,
  ): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'POST',
      path`/conversation/${id}/reply`,
      { body: params },
      options,
    );
  }

  async createSalesforceCase(
    id: string,
    params: CreateSalesforceCaseParams,
    options?: CallOptions,
  ): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'POST',
      path`/conversation/${id}/create-case`,
      { body: params },
      options,
    );
  }
}

import { BaseResource } from '../base-resource.js';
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
  async list(params?: ConversationListParams): Promise<ConversationListResponse> {
    const conversations = await this.field<{
      Conversations: { Total: number; Items: Conversation[] };
    }>('GET', path`/conversation`, 'Conversations', { query: params });
    return {
      Items: conversations.Items,
      Total: conversations.Total,
    };
  }

  async get(id: string): Promise<Conversation> {
    return this.field<{ Conversation: Conversation }>(
      'GET',
      path`/conversation/${id}`,
      'Conversation',
    );
  }

  async updateStatus(id: string, status: ConversationStatus): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('POST', path`/conversation/${id}`, { body: { status } });
  }

  async getTimeline(
    id: string,
    params?: ConversationTimelineParams,
  ): Promise<ConversationTimeline> {
    return this.field<{ Timeline: ConversationTimeline }>(
      'GET',
      path`/conversation/${id}/timeline`,
      'Timeline',
      {
        query: params,
      },
    );
  }

  async assign(id: string, params: AssignConversationParams): Promise<ConversationAssignment> {
    return this.field<{ Assignment: ConversationAssignment }>(
      'POST',
      path`/conversation/${id}/assign`,
      'Assignment',
      { body: params },
    );
  }

  async addNote(id: string, note: string): Promise<ConversationTimelineEntry> {
    return this.field<{ Note: ConversationTimelineEntry }>(
      'POST',
      path`/conversation/${id}/note`,
      'Note',
      {
        body: { note },
      },
    );
  }

  async updateTags(id: string, tags: string[]): Promise<ConversationTagRef[]> {
    return this.field<{ Tags: ConversationTagRef[] }>(
      'POST',
      path`/conversation/${id}/tag`,
      'Tags',
      {
        body: { tags },
      },
    );
  }

  async reply(id: string, params: ReplyConversationParams): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('POST', path`/conversation/${id}/reply`, { body: params });
  }

  async createSalesforceCase(
    id: string,
    params: CreateSalesforceCaseParams,
  ): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('POST', path`/conversation/${id}/create-case`, {
      body: params,
    });
  }
}

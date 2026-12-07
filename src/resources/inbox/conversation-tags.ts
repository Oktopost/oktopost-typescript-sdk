import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  ConversationTag,
  ConversationTagListParams,
  ConversationTagPageSize,
  UpdateConversationTagParams,
} from '../../types/inbox.js';

const MAX_PAGE_SIZE: ConversationTagPageSize = 20;

export class ConversationTagsResource extends BaseResource {
  async list(params?: ConversationTagListParams): Promise<PaginatedApiResponse<ConversationTag>> {
    return this.body<PaginatedApiResponse<ConversationTag>>('GET', path`/conversation-tag`, {
      query: { ...params, _count: params?._count ?? MAX_PAGE_SIZE },
    });
  }

  async *listAll(
    params?: Omit<ConversationTagListParams, '_page' | '_count'>,
  ): AsyncGenerator<ConversationTag, void, undefined> {
    yield* this.autoPaginate<ConversationTag>(path`/conversation-tag`, params, MAX_PAGE_SIZE);
  }

  async get(id: string): Promise<ConversationTag> {
    return this.field<{ Tag: ConversationTag }>('GET', path`/conversation-tag/${id}`, 'Tag');
  }

  async update(id: string, params: UpdateConversationTagParams): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('POST', path`/conversation-tag/${id}`, { body: params });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/conversation-tag/${id}`);
  }
}

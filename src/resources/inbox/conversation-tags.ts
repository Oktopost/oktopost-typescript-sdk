import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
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
  async list(
    params?: ConversationTagListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<ConversationTag>> {
    return this.body<PaginatedApiResponse<ConversationTag>>(
      'GET',
      path`/conversation-tag`,
      { query: { ...params, _count: params?._count ?? MAX_PAGE_SIZE } },
      options,
    );
  }

  async *listAll(
    params?: Omit<ConversationTagListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<ConversationTag, void, undefined> {
    yield* this.autoPaginate<ConversationTag>(
      path`/conversation-tag`,
      params,
      options,
      MAX_PAGE_SIZE,
    );
  }

  async get(id: string, options?: CallOptions): Promise<ConversationTag> {
    return this.field<{ Tag: ConversationTag }>(
      'GET',
      path`/conversation-tag/${id}`,
      'Tag',
      undefined,
      options,
    );
  }

  async update(
    id: string,
    params: UpdateConversationTagParams,
    options?: CallOptions,
  ): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'POST',
      path`/conversation-tag/${id}`,
      { body: params },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/conversation-tag/${id}`, undefined, options);
  }
}

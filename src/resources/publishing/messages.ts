import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Message,
  MessageListParams,
  CreateMessageParams,
  UpdateMessageParams,
} from '../../types/publishing.js';

export class MessagesResource extends BaseResource {
  async get(id: string, params?: { withTags?: 0 | 1 }, options?: CallOptions): Promise<Message> {
    return this.field<{ Message: Message }>(
      'GET',
      path`/message/${id}`,
      'Message',
      { query: params },
      options,
    );
  }

  async list(
    params?: MessageListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<Message>> {
    return this.body<PaginatedApiResponse<Message>>(
      'GET',
      path`/message`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<MessageListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Message, void, undefined> {
    yield* this.autoPaginate<Message>(path`/message`, params, options);
  }

  async create(params: CreateMessageParams, options?: CallOptions): Promise<Message> {
    return this.field<{ Message: Message }>(
      'POST',
      path`/message`,
      'Message',
      { body: params },
      options,
    );
  }

  async update(id: string, params: UpdateMessageParams, options?: CallOptions): Promise<Message> {
    return this.field<{ Message: Message }>(
      'POST',
      path`/message/${id}`,
      'Message',
      { body: params },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/message/${id}`, undefined, options);
  }
}

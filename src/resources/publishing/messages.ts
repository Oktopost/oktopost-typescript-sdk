import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Message,
  MessageListParams,
  CreateMessageParams,
  UpdateMessageParams,
} from '../../types/publishing.js';

export class MessagesResource extends BaseResource {
  async get(id: string, params?: { withTags?: 0 | 1 }): Promise<Message> {
    return this.field<{ Message: Message }>('GET', path`/message/${id}`, 'Message', {
      query: params,
    });
  }

  async list(params?: MessageListParams): Promise<PaginatedApiResponse<Message>> {
    return this.body<PaginatedApiResponse<Message>>('GET', path`/message`, { query: params });
  }

  async *listAll(
    params?: Omit<MessageListParams, '_page' | '_count'>,
  ): AsyncGenerator<Message, void, undefined> {
    yield* this.autoPaginate<Message>(path`/message`, params);
  }

  async create(params: CreateMessageParams): Promise<Message> {
    return this.field<{ Message: Message }>('POST', path`/message`, 'Message', { body: params });
  }

  async update(id: string, params: UpdateMessageParams): Promise<Message> {
    return this.field<{ Message: Message }>('POST', path`/message/${id}`, 'Message', {
      body: params,
    });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/message/${id}`);
  }
}

import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { unwrapList } from '../../http/unwrap.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Message,
  MessageListItem,
  MessageListParams,
  MessageListAllParams,
  MessageGetParams,
  CreateMessageParams,
  UpdateMessageParams,
} from '../../types/publishing.js';

export type SentMessageListItem = Omit<MessageListItem, 'AltTexts'> & { AltTexts: string | null };

// The list sends the stored column. `get()` sends Message::getAltTexts(), which reads a value that
// is empty or not valid JSON as no alt texts; list rows are read by the same rule.
function parseAltTexts(stored: string | null): string[] {
  if (!stored) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toMessageListItem(message: SentMessageListItem): MessageListItem {
  return { ...message, AltTexts: parseAltTexts(message.AltTexts) };
}

export class MessagesResource extends BaseResource {
  async get(id: string, params?: MessageGetParams, options?: CallOptions): Promise<Message> {
    return this.field<{ Message: Message }>(
      'GET',
      path`/message/${id}`,
      'Message',
      { query: params },
      options,
    );
  }

  async list(
    params: MessageListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<MessageListItem>> {
    const response = await this.send<PaginatedApiResponse<SentMessageListItem>>(
      'GET',
      path`/message`,
      { query: params },
      options,
    );
    return { ...response.body, Items: unwrapList(response, 'Items').map(toMessageListItem) };
  }

  async *listAll(
    params: MessageListAllParams,
    options?: CallOptions,
  ): AsyncGenerator<MessageListItem, void, undefined> {
    for await (const message of this.autoPaginate<SentMessageListItem>(
      path`/message`,
      params,
      options,
    )) {
      yield toMessageListItem(message);
    }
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

import { BaseResource } from '../base-resource.js';
import { sendEmptyList } from '../empty-values.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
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

// The list sends the stored JSON text. `get()` sends it parsed, and reads a value that is empty or
// not valid JSON as no alt texts; list rows are read by the same rule.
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

  async list(params: MessageListParams, options?: CallOptions): Promise<Page<MessageListItem>> {
    const page = await this.page<Page<SentMessageListItem>>(
      'GET',
      path`/message`,
      { query: params },
      options,
    );
    return { ...page, Items: page.Items.map(toMessageListItem) };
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

  /**
   * When the campaign already has a message with the same content, resolves to that one and adds
   * none; `tags` or `tagIds` then replace its tags.
   *
   * For a user whose role cannot approve, the message is saved as a draft, and `posts.create()`
   * refuses a draft.
   */
  async create(params: CreateMessageParams, options?: CallOptions): Promise<Message> {
    return this.field<{ Message: Message }>(
      'POST',
      path`/message`,
      'Message',
      { body: sendEmptyList(params, 'tags') },
      options,
    );
  }

  /**
   * For a message that was not sent yet. An update of one with a post that was sent, or failed, can
   * resolve to another message, with a new `Id` and without media unless `media` is sent too, and
   * delete the posts of the old one that were not sent: create a new message instead. For a user
   * whose role cannot approve, the message becomes a draft, as in `create()`.
   */
  async update(id: string, params: UpdateMessageParams, options?: CallOptions): Promise<Message> {
    return this.field<{ Message: Message }>(
      'POST',
      path`/message/${id}`,
      'Message',
      { body: sendEmptyList(params, 'tags') },
      options,
    );
  }

  /**
   * Also deletes the message's posts that were not sent, except shares from an advocacy board.
   * `get()` and `list()` still return a deleted message, with `IsAppMessage` `0`.
   */
  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/message/${id}`, undefined, options);
  }
}

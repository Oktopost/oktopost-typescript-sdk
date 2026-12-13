import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { unwrapNullable } from '../../http/unwrap.js';
import type { Page } from '../../types/common.js';
import type {
  BoardTopic,
  Topic,
  TopicListParams,
  CreateTopicParams,
  UpdateTopicParams,
} from '../../types/advocacy.js';

export class TopicsResource extends BaseResource {
  async list(params?: TopicListParams, options?: CallOptions): Promise<Page<Topic>> {
    return this.page<Page<Topic>>('GET', path`/board-topic`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<TopicListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Topic, void, undefined> {
    yield* this.autoPaginate<Topic>(path`/board-topic`, params, options);
  }

  /**
   * Resolves to the existing topic when the board already has one with this name, and to `null`,
   * with nothing added, when the API user may not create topics.
   */
  async create(params: CreateTopicParams, options?: CallOptions): Promise<BoardTopic | null> {
    const response = await this.send<{ BoardTopic: BoardTopic | null }>(
      'POST',
      path`/board-topic`,
      { body: params },
      options,
    );
    return unwrapNullable(response, 'BoardTopic');
  }

  /**
   * Renames a topic. Resolves with `Name` as sent here and `Modified` still the time of the
   * previous change.
   */
  async update(id: string, params: UpdateTopicParams, options?: CallOptions): Promise<BoardTopic> {
    const topic = await this.field<{ BoardTopic: BoardTopic }>(
      'POST',
      path`/board-topic/${id}`,
      'BoardTopic',
      { body: params },
      options,
    );
    return { ...topic, Name: params.name };
  }

  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/board-topic/${id}`, undefined, options);
  }
}

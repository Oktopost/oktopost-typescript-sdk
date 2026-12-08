import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  BoardTopic,
  Topic,
  TopicListParams,
  CreateTopicParams,
  UpdateTopicParams,
} from '../../types/advocacy.js';

export class TopicsResource extends BaseResource {
  async list(
    params?: TopicListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<Topic>> {
    return this.body<PaginatedApiResponse<Topic>>(
      'GET',
      path`/board-topic`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<TopicListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Topic, void, undefined> {
    yield* this.autoPaginate<Topic>(path`/board-topic`, params, options);
  }

  /**
   * Adds a topic to a board. If the board already has a topic with this name, the API answers with
   * that topic and adds none. Resolves to `null` when the API user's role may not create topics: the
   * API then answers success without adding one.
   */
  async create(params: CreateTopicParams, options?: CallOptions): Promise<BoardTopic | null> {
    return this.field<{ BoardTopic: BoardTopic | null }>(
      'POST',
      path`/board-topic`,
      'BoardTopic',
      { body: params },
      options,
    );
  }

  /**
   * Renames a topic. The API answers with the topic as it was loaded before the rename, so `Name`
   * is the name sent here (the value the API saves) and `Modified` is the time of the previous
   * change.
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

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/board-topic/${id}`, undefined, options);
  }
}

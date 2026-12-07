import { BaseResource } from '../base-resource.js';
import { unwrap } from '../../http/unwrap.js';
import type { BaseApiResponse, PaginatedApiResponse, SingleApiResponse } from '../../types/common.js';
import type {
  BoardTopic,
  Topic,
  TopicListParams,
  CreateTopicParams,
  UpdateTopicParams,
} from '../../types/advocacy.js';

export class TopicsResource extends BaseResource {
  async list(params?: TopicListParams): Promise<PaginatedApiResponse<Topic>> {
    return this.httpClient.get<PaginatedApiResponse<Topic>>(
      '/board-topic',
      params,
    );
  }

  async *listAll(
    params?: Omit<TopicListParams, '_page' | '_count'>,
  ): AsyncGenerator<Topic, void, undefined> {
    yield* this.autoPaginate<Topic>(
      '/board-topic',
      params,
    );
  }

  /**
   * Adds a topic to a board. If the board already has a topic with this name, the API answers with
   * that topic and adds none. Resolves to `null` when the API user's role may not create topics: the
   * API then answers success without adding one.
   */
  async create(params: CreateTopicParams): Promise<BoardTopic | null> {
    const response = await this.httpClient.post<SingleApiResponse<'BoardTopic', BoardTopic | null>>(
      '/board-topic',
      params,
    );
    return unwrap(response, 'BoardTopic');
  }

  /**
   * Renames a topic. The API answers with the topic as it was loaded before the rename, so `Name`
   * is the name sent here (the value the API saves) and `Modified` is the time of the previous
   * change.
   */
  async update(id: string, params: UpdateTopicParams): Promise<BoardTopic> {
    const response = await this.httpClient.post<SingleApiResponse<'BoardTopic', BoardTopic>>(
      `/board-topic/${id}`,
      params,
    );
    return { ...unwrap(response, 'BoardTopic'), Name: params.name };
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.httpClient.delete<BaseApiResponse>(`/board-topic/${id}`);
  }
}

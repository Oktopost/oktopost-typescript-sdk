import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Story,
  StoryListParams,
  CreateStoryParams,
  UpdateStoryParams,
} from '../../types/advocacy.js';

export class StoriesResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<Story> {
    return this.field<{ Item: Story }>('GET', path`/story/${id}`, 'Item', undefined, options);
  }

  async list(
    params?: StoryListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<Story>> {
    return this.body<PaginatedApiResponse<Story>>('GET', path`/story`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<StoryListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Story, void, undefined> {
    yield* this.autoPaginate<Story>(path`/story`, params, options);
  }

  async create(params: CreateStoryParams, options?: CallOptions): Promise<Story> {
    return this.field<{ Item: Story }>('POST', path`/story`, 'Item', { body: params }, options);
  }

  async update(id: string, params: UpdateStoryParams, options?: CallOptions): Promise<Story> {
    return this.field<{ Item: Story }>(
      'POST',
      path`/story/${id}`,
      'Item',
      { body: params },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/story/${id}`, undefined, options);
  }
}

import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Story,
  StoryListParams,
  CreateStoryParams,
  UpdateStoryParams,
} from '../../types/advocacy.js';

export class StoriesResource extends BaseResource {
  async get(id: string): Promise<Story> {
    return this.field<{ Item: Story }>('GET', path`/story/${id}`, 'Item');
  }

  async list(params?: StoryListParams): Promise<PaginatedApiResponse<Story>> {
    return this.body<PaginatedApiResponse<Story>>('GET', path`/story`, { query: params });
  }

  async *listAll(
    params?: Omit<StoryListParams, '_page' | '_count'>,
  ): AsyncGenerator<Story, void, undefined> {
    yield* this.autoPaginate<Story>(path`/story`, params);
  }

  async create(params: CreateStoryParams): Promise<Story> {
    return this.field<{ Item: Story }>('POST', path`/story`, 'Item', { body: params });
  }

  async update(id: string, params: UpdateStoryParams): Promise<Story> {
    return this.field<{ Item: Story }>('POST', path`/story/${id}`, 'Item', { body: params });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/story/${id}`);
  }
}

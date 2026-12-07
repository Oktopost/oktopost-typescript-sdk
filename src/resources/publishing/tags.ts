import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Tag,
  TagListParams,
  CreateTagParams,
  UpdateTagParams,
} from '../../types/publishing.js';

export class TagsResource extends BaseResource {
  async get(id: string): Promise<Tag> {
    return this.field<{ Tag: Tag }>('GET', path`/tag/${id}`, 'Tag');
  }

  async list(params?: TagListParams): Promise<PaginatedApiResponse<Tag>> {
    return this.body<PaginatedApiResponse<Tag>>('GET', path`/tag`, { query: params });
  }

  async *listAll(
    params?: Omit<TagListParams, '_page' | '_count'>,
  ): AsyncGenerator<Tag, void, undefined> {
    yield* this.autoPaginate<Tag>(path`/tag`, params);
  }

  async create(params: CreateTagParams): Promise<Tag> {
    return this.field<{ Tag: Tag }>('POST', path`/tag`, 'Tag', { body: params });
  }

  async update(id: string, params: UpdateTagParams): Promise<Tag> {
    return this.field<{ Tag: Tag }>('POST', path`/tag/${id}`, 'Tag', { body: params });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/tag/${id}`);
  }
}

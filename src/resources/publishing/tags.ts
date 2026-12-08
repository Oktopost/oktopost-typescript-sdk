import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Tag,
  TagListParams,
  CreateTagParams,
  UpdateTagParams,
} from '../../types/publishing.js';

export class TagsResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<Tag> {
    return this.field<{ Tag: Tag }>('GET', path`/tag/${id}`, 'Tag', undefined, options);
  }

  async list(params?: TagListParams, options?: CallOptions): Promise<PaginatedApiResponse<Tag>> {
    return this.body<PaginatedApiResponse<Tag>>('GET', path`/tag`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<TagListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Tag, void, undefined> {
    yield* this.autoPaginate<Tag>(path`/tag`, params, options);
  }

  async create(params: CreateTagParams, options?: CallOptions): Promise<Tag> {
    return this.field<{ Tag: Tag }>('POST', path`/tag`, 'Tag', { body: params }, options);
  }

  async update(id: string, params: UpdateTagParams, options?: CallOptions): Promise<Tag> {
    return this.field<{ Tag: Tag }>('POST', path`/tag/${id}`, 'Tag', { body: params }, options);
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/tag/${id}`, undefined, options);
  }
}

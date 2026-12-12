import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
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

  async list(params?: TagListParams, options?: CallOptions): Promise<Page<Tag>> {
    return this.page<Page<Tag>>('GET', path`/tag`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<TagListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Tag, void, undefined> {
    yield* this.autoPaginate<Tag>(path`/tag`, params, options);
  }

  /** Resolves to the existing tag when the account has one with this name, whatever the case. */
  async create(params: CreateTagParams, options?: CallOptions): Promise<Tag> {
    return this.field<{ Tag: Tag }>('POST', path`/tag`, 'Tag', { body: params }, options);
  }

  /** For a user whose role may not edit tags, changes nothing and resolves to the tag as it was. */
  async update(id: string, params: UpdateTagParams, options?: CallOptions): Promise<Tag> {
    return this.field<{ Tag: Tag }>('POST', path`/tag/${id}`, 'Tag', { body: params }, options);
  }

  /** For a user whose role may not delete tags, resolves and deletes nothing. */
  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/tag/${id}`, undefined, options);
  }
}

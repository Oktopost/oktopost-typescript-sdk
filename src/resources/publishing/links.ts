import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type {
  Link,
  LinkListItem,
  LinkListParams,
  LinkRecord,
  UpdateLinkParams,
} from '../../types/publishing.js';

export class LinksResource extends BaseResource {
  async getByHash(hash: string, options?: CallOptions): Promise<Link> {
    return this.field<{ Link: Link }>('GET', path`/link/${hash}`, 'Link', undefined, options);
  }

  async list(
    params?: LinkListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<LinkListItem>> {
    return this.body<PaginatedApiResponse<LinkListItem>>(
      'GET',
      path`/link`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<LinkListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<LinkListItem, void, undefined> {
    yield* this.autoPaginate<LinkListItem>(path`/link`, params, options);
  }

  async update(id: string, params: UpdateLinkParams, options?: CallOptions): Promise<LinkRecord> {
    return this.field<{ Link: LinkRecord }>(
      'POST',
      path`/link/${id}`,
      'Link',
      { body: params },
      options,
    );
  }
}

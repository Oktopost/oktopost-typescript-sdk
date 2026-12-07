import { BaseResource } from '../base-resource.js';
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
  async getByHash(hash: string): Promise<Link> {
    return this.field<{ Link: Link }>('GET', path`/link/${hash}`, 'Link');
  }

  async list(params?: LinkListParams): Promise<PaginatedApiResponse<LinkListItem>> {
    return this.body<PaginatedApiResponse<LinkListItem>>('GET', path`/link`, { query: params });
  }

  async *listAll(
    params?: Omit<LinkListParams, '_page' | '_count'>,
  ): AsyncGenerator<LinkListItem, void, undefined> {
    yield* this.autoPaginate<LinkListItem>(path`/link`, params);
  }

  async update(id: string, params: UpdateLinkParams): Promise<LinkRecord> {
    return this.field<{ Link: LinkRecord }>('POST', path`/link/${id}`, 'Link', { body: params });
  }
}

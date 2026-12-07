import { BaseResource } from '../base-resource.js';
import { unwrap } from '../../http/unwrap.js';
import type { PaginatedApiResponse, SingleApiResponse } from '../../types/common.js';
import type {
  Link,
  LinkListItem,
  LinkListParams,
  LinkRecord,
  UpdateLinkParams,
} from '../../types/publishing.js';

export class LinksResource extends BaseResource {
  async getByHash(hash: string): Promise<Link> {
    const response = await this.httpClient.get<SingleApiResponse<'Link', Link>>(`/link/${hash}`);
    return unwrap(response, 'Link');
  }

  async list(params?: LinkListParams): Promise<PaginatedApiResponse<LinkListItem>> {
    return this.httpClient.get<PaginatedApiResponse<LinkListItem>>(
      '/link',
      params,
    );
  }

  async *listAll(
    params?: Omit<LinkListParams, '_page' | '_count'>,
  ): AsyncGenerator<LinkListItem, void, undefined> {
    yield* this.autoPaginate<LinkListItem>('/link', params);
  }

  async update(id: string, params: UpdateLinkParams): Promise<LinkRecord> {
    const response = await this.httpClient.post<SingleApiResponse<'Link', LinkRecord>>(
      `/link/${id}`,
      params,
    );
    return unwrap(response, 'Link');
  }
}

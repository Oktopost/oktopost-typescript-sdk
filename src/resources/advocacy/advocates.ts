import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Advocate,
  AdvocateListItem,
  AdvocateListParams,
  AdvocateGetParams,
  InviteAdvocateParams,
  InviteAdvocatesResponse,
  BulkInviteAdvocatesParams,
  BulkInviteAdvocatesResponse,
} from '../../types/advocacy.js';

export class AdvocatesResource extends BaseResource {
  async get(id: string, params?: AdvocateGetParams, options?: CallOptions): Promise<Advocate> {
    return this.field<{ Advocate: Advocate }>(
      'GET',
      path`/advocate/${id}`,
      'Advocate',
      { query: params },
      options,
    );
  }

  async list(
    params?: AdvocateListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<AdvocateListItem>> {
    return this.body<PaginatedApiResponse<AdvocateListItem>>(
      'GET',
      path`/advocate`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<AdvocateListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<AdvocateListItem, void, undefined> {
    yield* this.autoPaginate<AdvocateListItem>(path`/advocate`, params, options);
  }

  async invite(
    params: InviteAdvocateParams,
    options?: CallOptions,
  ): Promise<InviteAdvocatesResponse> {
    return this.body<InviteAdvocatesResponse>('POST', path`/advocate`, { body: params }, options);
  }

  async bulkInvite(
    params: BulkInviteAdvocatesParams,
    options?: CallOptions,
  ): Promise<BulkInviteAdvocatesResponse> {
    return this.body<BulkInviteAdvocatesResponse>(
      'POST',
      path`/advocate/bulk`,
      { body: params },
      options,
    );
  }

  async delete(id: string, boardId: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'DELETE',
      path`/advocate/${id}`,
      { query: { boardId } },
      options,
    );
  }
}

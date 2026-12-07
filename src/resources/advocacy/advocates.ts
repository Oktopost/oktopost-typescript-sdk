import { BaseResource } from '../base-resource.js';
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
  async get(id: string, params?: AdvocateGetParams): Promise<Advocate> {
    return this.field<{ Advocate: Advocate }>('GET', path`/advocate/${id}`, 'Advocate', {
      query: params,
    });
  }

  async list(params?: AdvocateListParams): Promise<PaginatedApiResponse<AdvocateListItem>> {
    return this.body<PaginatedApiResponse<AdvocateListItem>>('GET', path`/advocate`, {
      query: params,
    });
  }

  async *listAll(
    params?: Omit<AdvocateListParams, '_page' | '_count'>,
  ): AsyncGenerator<AdvocateListItem, void, undefined> {
    yield* this.autoPaginate<AdvocateListItem>(path`/advocate`, params);
  }

  async invite(params: InviteAdvocateParams): Promise<InviteAdvocatesResponse> {
    return this.body<InviteAdvocatesResponse>('POST', path`/advocate`, { body: params });
  }

  async bulkInvite(params: BulkInviteAdvocatesParams): Promise<BulkInviteAdvocatesResponse> {
    return this.body<BulkInviteAdvocatesResponse>('POST', path`/advocate/bulk`, { body: params });
  }

  async delete(id: string, boardId: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/advocate/${id}`, { query: { boardId } });
  }
}

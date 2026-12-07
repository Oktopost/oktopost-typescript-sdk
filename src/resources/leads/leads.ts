import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type { Lead, LeadListParams } from '../../types/leads.js';

export class LeadsResource extends BaseResource {
  async get(id: string): Promise<Lead> {
    return this.field<{ Lead: Lead }>('GET', path`/lead/${id}`, 'Lead');
  }

  async list(params?: LeadListParams): Promise<PaginatedApiResponse<Lead>> {
    return this.body<PaginatedApiResponse<Lead>>('GET', path`/lead`, { query: params });
  }

  async *listAll(
    params?: Omit<LeadListParams, '_page' | '_count'>,
  ): AsyncGenerator<Lead, void, undefined> {
    yield* this.autoPaginate<Lead>(path`/lead`, params);
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/lead/${id}`);
  }
}

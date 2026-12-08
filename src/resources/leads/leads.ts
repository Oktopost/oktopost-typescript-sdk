import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type { Lead, LeadListParams } from '../../types/leads.js';

export class LeadsResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<Lead> {
    return this.field<{ Lead: Lead }>('GET', path`/lead/${id}`, 'Lead', undefined, options);
  }

  async list(params?: LeadListParams, options?: CallOptions): Promise<PaginatedApiResponse<Lead>> {
    return this.body<PaginatedApiResponse<Lead>>('GET', path`/lead`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<LeadListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Lead, void, undefined> {
    yield* this.autoPaginate<Lead>(path`/lead`, params, options);
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/lead/${id}`, undefined, options);
  }
}

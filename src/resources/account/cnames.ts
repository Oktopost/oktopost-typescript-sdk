import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Cname,
  CnameListParams,
  CreateCnameParams,
  UpdateCnameParams,
} from '../../types/account.js';

export class CnamesResource extends BaseResource {
  /** Pages hold 10 CNAMEs unless `_count` says otherwise. They come in no set order. */
  async list(
    params?: CnameListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<Cname>> {
    return this.body<PaginatedApiResponse<Cname>>('GET', path`/cname`, { query: params }, options);
  }

  async *listAll(options?: CallOptions): AsyncGenerator<Cname, void, undefined> {
    yield* this.autoPaginate<Cname>(path`/cname`, undefined, options);
  }

  async create(params: CreateCnameParams, options?: CallOptions): Promise<Cname> {
    return this.field<{ Cname: Cname }>('POST', path`/cname`, 'Cname', { body: params }, options);
  }

  async update(id: string, params: UpdateCnameParams, options?: CallOptions): Promise<Cname> {
    return this.field<{ Cname: Cname }>(
      'POST',
      path`/cname/${id}`,
      'Cname',
      { body: params },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/cname/${id}`, undefined, options);
  }
}

import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type { Cname, CreateCnameParams, UpdateCnameParams } from '../../types/account.js';

export class CnamesResource extends BaseResource {
  async list(): Promise<PaginatedApiResponse<Cname>> {
    return this.body<PaginatedApiResponse<Cname>>('GET', path`/cname`);
  }

  async create(params: CreateCnameParams): Promise<Cname> {
    return this.field<{ Cname: Cname }>('POST', path`/cname`, 'Cname', { body: params });
  }

  async update(id: string, params: UpdateCnameParams): Promise<Cname> {
    return this.field<{ Cname: Cname }>('POST', path`/cname/${id}`, 'Cname', { body: params });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/cname/${id}`);
  }
}

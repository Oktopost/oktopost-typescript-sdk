import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type {
  CannedResponse,
  CannedResponseListParams,
  CreateCannedResponseParams,
} from '../../types/inbox.js';

export class CannedResponsesResource extends BaseResource {
  async list(
    params?: CannedResponseListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<CannedResponse>> {
    return this.body<PaginatedApiResponse<CannedResponse>>(
      'GET',
      path`/canned-response`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<CannedResponseListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<CannedResponse, void, undefined> {
    yield* this.autoPaginate<CannedResponse>(path`/canned-response`, params, options);
  }

  async get(id: string, options?: CallOptions): Promise<CannedResponse> {
    return this.field<{ CannedResponse: CannedResponse }>(
      'GET',
      path`/canned-response/${id}`,
      'CannedResponse',
      undefined,
      options,
    );
  }

  async create(params: CreateCannedResponseParams, options?: CallOptions): Promise<CannedResponse> {
    return this.field<{ CannedResponse: CannedResponse }>(
      'POST',
      path`/canned-response`,
      'CannedResponse',
      { body: params },
      options,
    );
  }
}

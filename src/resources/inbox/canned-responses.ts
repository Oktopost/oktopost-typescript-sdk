import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type {
  CannedResponse,
  CannedResponseListParams,
  CreateCannedResponseParams,
} from '../../types/inbox.js';

export class CannedResponsesResource extends BaseResource {
  async list(params?: CannedResponseListParams): Promise<PaginatedApiResponse<CannedResponse>> {
    return this.body<PaginatedApiResponse<CannedResponse>>('GET', path`/canned-response`, {
      query: params,
    });
  }

  async *listAll(
    params?: Omit<CannedResponseListParams, '_page' | '_count'>,
  ): AsyncGenerator<CannedResponse, void, undefined> {
    yield* this.autoPaginate<CannedResponse>(path`/canned-response`, params);
  }

  async get(id: string): Promise<CannedResponse> {
    return this.field<{ CannedResponse: CannedResponse }>(
      'GET',
      path`/canned-response/${id}`,
      'CannedResponse',
    );
  }

  async create(params: CreateCannedResponseParams): Promise<CannedResponse> {
    return this.field<{ CannedResponse: CannedResponse }>(
      'POST',
      path`/canned-response`,
      'CannedResponse',
      {
        body: params,
      },
    );
  }
}

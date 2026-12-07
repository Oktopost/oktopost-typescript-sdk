import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  StreamTab,
  CreateStreamTabParams,
  UpdateStreamTabParams,
} from '../../types/streams.js';

export class StreamTabsResource extends BaseResource {
  async get(id: string): Promise<StreamTab> {
    return this.field<{ StreamTab: StreamTab }>('GET', path`/stream-tab/${id}`, 'StreamTab');
  }

  async list(): Promise<PaginatedApiResponse<StreamTab>> {
    return this.body<PaginatedApiResponse<StreamTab>>('GET', path`/stream-tab`);
  }

  async create(params: CreateStreamTabParams): Promise<StreamTab> {
    return this.field<{ StreamTab: StreamTab }>('POST', path`/stream-tab`, 'StreamTab', {
      body: params,
    });
  }

  async update(id: string, params: UpdateStreamTabParams): Promise<StreamTab> {
    return this.field<{ StreamTab: StreamTab }>('POST', path`/stream-tab/${id}`, 'StreamTab', {
      body: params,
    });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/stream-tab/${id}`);
  }
}

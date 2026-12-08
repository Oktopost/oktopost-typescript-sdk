import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  StreamTab,
  StreamTabListParams,
  CreateStreamTabParams,
  UpdateStreamTabParams,
} from '../../types/streams.js';

export class StreamTabsResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<StreamTab> {
    return this.field<{ StreamTab: StreamTab }>(
      'GET',
      path`/stream-tab/${id}`,
      'StreamTab',
      undefined,
      options,
    );
  }

  /** The API lists the stream tabs of the API user only. */
  async list(
    params?: StreamTabListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<StreamTab>> {
    return this.body<PaginatedApiResponse<StreamTab>>(
      'GET',
      path`/stream-tab`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<StreamTabListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<StreamTab, void, undefined> {
    yield* this.autoPaginate<StreamTab>(path`/stream-tab`, params, options);
  }

  async create(params: CreateStreamTabParams, options?: CallOptions): Promise<StreamTab> {
    return this.field<{ StreamTab: StreamTab }>(
      'POST',
      path`/stream-tab`,
      'StreamTab',
      { body: params },
      options,
    );
  }

  async update(
    id: string,
    params: UpdateStreamTabParams,
    options?: CallOptions,
  ): Promise<StreamTab> {
    return this.field<{ StreamTab: StreamTab }>(
      'POST',
      path`/stream-tab/${id}`,
      'StreamTab',
      { body: params },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/stream-tab/${id}`, undefined, options);
  }
}

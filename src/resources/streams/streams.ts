import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse } from '../../types/common.js';
import type {
  Stream,
  StreamListParams,
  CreateStreamParams,
  UpdateStreamPositionParams,
} from '../../types/streams.js';

export class StreamsResource extends BaseResource {
  async list(params?: StreamListParams, options?: CallOptions): Promise<Stream[]> {
    return this.field<{ Items: Stream[] }>(
      'GET',
      path`/stream`,
      'Items',
      { query: params },
      options,
    );
  }

  async create(params: CreateStreamParams, options?: CallOptions): Promise<Stream> {
    return this.field<{ Stream: Stream }>(
      'POST',
      path`/stream`,
      'Stream',
      { body: params },
      options,
    );
  }

  async updatePosition(
    id: string,
    params: UpdateStreamPositionParams,
    options?: CallOptions,
  ): Promise<Stream> {
    return this.field<{ Stream: Stream }>(
      'POST',
      path`/stream/${id}`,
      'Stream',
      { body: params },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/stream/${id}`, undefined, options);
  }
}

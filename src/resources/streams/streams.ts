import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse } from '../../types/common.js';
import type {
  Stream,
  StreamListParams,
  CreateStreamParams,
  UpdateStreamPositionParams,
} from '../../types/streams.js';

export class StreamsResource extends BaseResource {
  async list(params?: StreamListParams): Promise<Stream[]> {
    return this.field<{ Items: Stream[] }>('GET', path`/stream`, 'Items', { query: params });
  }

  async create(params: CreateStreamParams): Promise<Stream> {
    return this.field<{ Stream: Stream }>('POST', path`/stream`, 'Stream', { body: params });
  }

  async updatePosition(id: string, params: UpdateStreamPositionParams): Promise<Stream> {
    return this.field<{ Stream: Stream }>('POST', path`/stream/${id}`, 'Stream', { body: params });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/stream/${id}`);
  }
}

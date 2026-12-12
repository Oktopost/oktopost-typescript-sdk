import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
import type {
  Stream,
  StreamListParams,
  CreateStreamParams,
  UpdateStreamPositionParams,
} from '../../types/streams.js';

export class StreamsResource extends BaseResource {
  async list(params?: StreamListParams, options?: CallOptions): Promise<Page<Stream>> {
    return this.page<Page<Stream>>('GET', path`/stream`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<StreamListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Stream, void, undefined> {
    yield* this.autoPaginate<Stream>(path`/stream`, params, options);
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

  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/stream/${id}`, undefined, options);
  }
}

import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type { Board } from '../../types/advocacy.js';

export class BoardsResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<Board> {
    return this.field<{ Board: Board }>('GET', path`/board/${id}`, 'Board', undefined, options);
  }

  async list(options?: CallOptions): Promise<PaginatedApiResponse<Board>> {
    return this.body<PaginatedApiResponse<Board>>('GET', path`/board`, undefined, options);
  }

  async *listAll(options?: CallOptions): AsyncGenerator<Board, void, undefined> {
    yield* this.autoPaginate<Board>(path`/board`, undefined, options);
  }
}

import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type { Board } from '../../types/advocacy.js';

export class BoardsResource extends BaseResource {
  async get(id: string): Promise<Board> {
    return this.field<{ Board: Board }>('GET', path`/board/${id}`, 'Board');
  }

  async list(): Promise<PaginatedApiResponse<Board>> {
    return this.body<PaginatedApiResponse<Board>>('GET', path`/board`);
  }

  async *listAll(): AsyncGenerator<Board, void, undefined> {
    yield* this.autoPaginate<Board>(path`/board`);
  }
}

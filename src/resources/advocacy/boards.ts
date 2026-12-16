import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
import type { Board } from '../../types/advocacy.js';

export class BoardsResource extends BaseResource {
  /** Finds active boards only: for an inactive one it throws an `OktopostError`. */
  async get(id: string, options?: CallOptions): Promise<Board> {
    return this.field<{ Board: Board }>('GET', path`/board/${id}`, 'Board', undefined, options);
  }

  /** The active boards the API user can see, at most 100. */
  async list(options?: CallOptions): Promise<Page<Board>> {
    return this.page<Page<Board>>('GET', path`/board`, undefined, options);
  }

  async *listAll(options?: CallOptions): AsyncGenerator<Board, void, undefined> {
    yield* this.autoPaginate<Board>(path`/board`, undefined, options);
  }
}

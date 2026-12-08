import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse } from '../../types/common.js';
import type { AddBoardMessageParams, RemoveBoardMessageParams } from '../../types/advocacy.js';

export class BoardMessagesResource extends BaseResource {
  async add(params: AddBoardMessageParams, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('POST', path`/board-message`, { body: params }, options);
  }

  async remove(params: RemoveBoardMessageParams, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'DELETE',
      path`/board-message`,
      { query: { boardId: params.boardId, messageId: params.messageId } },
      options,
    );
  }
}

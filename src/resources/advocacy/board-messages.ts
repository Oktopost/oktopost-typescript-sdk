import { BaseResource } from '../base-resource.js';
import { checkPlainObject, type CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { CreateBoardMessageParams, DeleteBoardMessageParams } from '../../types/advocacy.js';

export class BoardMessagesResource extends BaseResource {
  /** Pins the message to the board. Pinning it again replaces its dates and `important`. */
  async create(params: CreateBoardMessageParams, options?: CallOptions): Promise<void> {
    await this.send('POST', path`/board-message`, { body: params }, options);
  }

  /** Unpins the message from this board; the message itself stays. */
  async delete(params: DeleteBoardMessageParams, options?: CallOptions): Promise<void> {
    checkPlainObject(params, 'params', 'DELETE /board-message');
    await this.send(
      'DELETE',
      path`/board-message`,
      { query: { boardId: params.boardId, messageId: params.messageId } },
      options,
    );
  }
}

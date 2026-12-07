import { BaseResource } from '../base-resource.js';
import { unwrap } from '../../http/unwrap.js';
import type { BaseApiResponse } from '../../types/common.js';
import type { Comment, CommentListParams, CommentsByPostlogParams } from '../../types/inbox.js';

export class CommentsResource extends BaseResource {
  /**
   * The comments on all of the account's posts.
   * @deprecated The API docs mark `/v2/comments` deprecated; use `conversations.getTimeline`.
   */
  async list(params?: CommentListParams): Promise<Comment[]> {
    const response = await this.httpClient.get<BaseApiResponse & { Data: Comment[] }>(
      '/comments',
      params,
    );
    return unwrap(response, 'Data');
  }

  /**
   * The comments on one social post (postlog). Paging with `params` works only for X (Twitter)
   * posts; for other networks only the first page is reliable (see `CommentsByPostlogParams`).
   * @deprecated The API docs mark `/v2/comments` deprecated; use `conversations.getTimeline`.
   */
  async listByPostlog(postlogId: string, params?: CommentsByPostlogParams): Promise<Comment[]> {
    const response = await this.httpClient.get<BaseApiResponse & { Data: Comment[] }>(
      `/comments/${encodeURIComponent(postlogId)}`,
      params,
    );
    return unwrap(response, 'Data');
  }
}

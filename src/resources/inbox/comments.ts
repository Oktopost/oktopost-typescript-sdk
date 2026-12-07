import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { Comment, CommentListParams, CommentsByPostlogParams } from '../../types/inbox.js';

export class CommentsResource extends BaseResource {
  /**
   * The comments on all of the account's posts.
   * @deprecated The API docs mark `/v2/comments` deprecated; use `conversations.getTimeline`.
   */
  async list(params?: CommentListParams): Promise<Comment[]> {
    return this.field<{ Data: Comment[] }>('GET', path`/comments`, 'Data', { query: params });
  }

  /**
   * The comments on one social post (postlog). Paging with `params` works only for X (Twitter)
   * posts; for other networks only the first page is reliable (see `CommentsByPostlogParams`).
   * @deprecated The API docs mark `/v2/comments` deprecated; use `conversations.getTimeline`.
   */
  async listByPostlog(postlogId: string, params?: CommentsByPostlogParams): Promise<Comment[]> {
    return this.field<{ Data: Comment[] }>(
      'GET',
      path`/comments/${encodeURIComponent(postlogId)}`,
      'Data',
      {
        query: params,
      },
    );
  }
}

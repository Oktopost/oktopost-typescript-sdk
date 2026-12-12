import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { PostAnalyticsStats } from '../../types/analytics.js';

export class PostAnalyticsResource extends BaseResource {
  /**
   * `postId` is the id of a post, or of one of its postlogs for the numbers of a single profile.
   */
  async get(postId: string, options?: CallOptions): Promise<PostAnalyticsStats> {
    return this.field<{ Stats: PostAnalyticsStats }>(
      'GET',
      path`/analytics/${postId}`,
      'Stats',
      undefined,
      options,
    );
  }
}

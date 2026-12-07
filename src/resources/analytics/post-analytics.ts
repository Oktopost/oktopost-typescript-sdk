import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { PostAnalyticsStats } from '../../types/analytics.js';

export class PostAnalyticsResource extends BaseResource {
  async get(postId: string): Promise<PostAnalyticsStats> {
    return this.field<{ Stats: PostAnalyticsStats }>('GET', path`/analytics/${postId}`, 'Stats');
  }
}

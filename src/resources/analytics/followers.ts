import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { FollowerDataPoint, FollowersParams } from '../../types/analytics.js';

export class FollowersResource extends BaseResource {
  async get(credentialId: string, params?: FollowersParams): Promise<FollowerDataPoint[]> {
    return this.field<{ Data: FollowerDataPoint[] }>(
      'GET',
      path`/followers/${credentialId}`,
      'Data',
      {
        query: params,
      },
    );
  }
}

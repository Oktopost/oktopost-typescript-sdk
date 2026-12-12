import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path, requireId } from '../../http/path.js';
import { unwrap } from '../../http/unwrap.js';
import type { Postlog, PostlogStats, PostlogGetParams } from '../../types/publishing.js';

/** Stats as the API sends them: `EngagementsNetworkSpecific` is `[]` on X and Bluesky. */
type SentPostlogStats = Omit<PostlogStats, 'EngagementsNetworkSpecific'> & {
  EngagementsNetworkSpecific: PostlogStats['EngagementsNetworkSpecific'] | [];
};

function hasSpecificMetrics(stats: SentPostlogStats): stats is PostlogStats {
  return !Array.isArray(stats.EngagementsNetworkSpecific);
}

export class PostLogResource extends BaseResource {
  async listByPost(postId: string, options?: CallOptions): Promise<Postlog[]> {
    return this.field<{ Postlogs: Postlog[] }>(
      'GET',
      path`/postlog`,
      'Postlogs',
      { query: { postId: requireId(postId, 'send postId of GET /postlog') } },
      options,
    );
  }

  async get(id: string, params?: PostlogGetParams, options?: CallOptions): Promise<Postlog> {
    const response = await this.send<{ Postlog: Postlog; Stats?: SentPostlogStats }>(
      'GET',
      path`/postlog/${id}`,
      { query: params },
      options,
    );
    const postlog = unwrap(response, 'Postlog');
    const { Stats } = response.body;
    if (!Stats) {
      return postlog;
    }
    return {
      ...postlog,
      Stats: hasSpecificMetrics(Stats) ? Stats : { ...Stats, EngagementsNetworkSpecific: {} },
    };
  }
}

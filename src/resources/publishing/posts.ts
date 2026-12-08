import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { unwrap } from '../../http/unwrap.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Post,
  PostStats,
  PostListParams,
  PostGetParams,
  CreatePostParams,
  UpdatePostParams,
  ChangePostCampaignParams,
} from '../../types/publishing.js';

export class PostsResource extends BaseResource {
  async get(id: string, params?: PostGetParams, options?: CallOptions): Promise<Post> {
    const response = await this.send<{ Post: Post; Stats?: PostStats }>(
      'GET',
      path`/post/${id}`,
      { query: params },
      options,
    );
    const post = unwrap(response, 'Post');
    const { Stats } = response.body;
    return Stats ? { ...post, Stats } : post;
  }

  async list(params?: PostListParams, options?: CallOptions): Promise<PaginatedApiResponse<Post>> {
    return this.body<PaginatedApiResponse<Post>>('GET', path`/post`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<PostListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Post, void, undefined> {
    yield* this.autoPaginate<Post>(path`/post`, params, options);
  }

  async create(params: CreatePostParams, options?: CallOptions): Promise<Post> {
    return this.field<{ Post: Post }>('POST', path`/post`, 'Post', { body: params }, options);
  }

  async update(id: string, params: UpdatePostParams, options?: CallOptions): Promise<Post> {
    const body = params.firstComment === null ? { ...params, firstComment: 'null' } : { ...params };
    return this.field<{ Post: Post }>('POST', path`/post/${id}`, 'Post', { body }, options);
  }

  async changeCampaign(
    id: string,
    params: ChangePostCampaignParams,
    options?: CallOptions,
  ): Promise<Post> {
    return this.field<{ Post: Post }>(
      'POST',
      path`/post/${id}/change-campaign`,
      'Post',
      { body: params },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/post/${id}`, undefined, options);
  }
}

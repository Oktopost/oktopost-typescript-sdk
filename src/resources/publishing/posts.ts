import { BaseResource } from '../base-resource.js';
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
  async get(id: string, params?: PostGetParams): Promise<Post> {
    const response = await this.send<{ Post: Post; Stats?: PostStats }>('GET', path`/post/${id}`, {
      query: params,
    });
    const post = unwrap(response, 'Post');
    const { Stats } = response.body;
    return Stats ? { ...post, Stats } : post;
  }

  async list(params?: PostListParams): Promise<PaginatedApiResponse<Post>> {
    return this.body<PaginatedApiResponse<Post>>('GET', path`/post`, { query: params });
  }

  async *listAll(
    params?: Omit<PostListParams, '_page' | '_count'>,
  ): AsyncGenerator<Post, void, undefined> {
    yield* this.autoPaginate<Post>(path`/post`, params);
  }

  async create(params: CreatePostParams): Promise<Post> {
    return this.field<{ Post: Post }>('POST', path`/post`, 'Post', { body: params });
  }

  async update(id: string, params: UpdatePostParams): Promise<Post> {
    const body = params.firstComment === null ? { ...params, firstComment: 'null' } : { ...params };
    return this.field<{ Post: Post }>('POST', path`/post/${id}`, 'Post', { body });
  }

  async changeCampaign(id: string, params: ChangePostCampaignParams): Promise<Post> {
    return this.field<{ Post: Post }>('POST', path`/post/${id}/change-campaign`, 'Post', {
      body: params,
    });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/post/${id}`);
  }
}

import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { unwrap, unwrapList } from '../../http/unwrap.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Post,
  Postlog,
  PostStats,
  PostListParams,
  PostGetParams,
  CreatePostParams,
  UpdatePostParams,
  ChangePostCampaignParams,
} from '../../types/publishing.js';

type SentPost = Omit<Post, 'Credentials'> & { Credentials: string };

// `GET /post` joins the profile ids with `,` (GROUP_CONCAT in QueryPosts) and every other answer
// joins them with `|` (Post::getData, PostMapper), so the ids are split on both.
const CREDENTIAL_SEPARATOR = /[,|]/;

function toPost(post: SentPost): Post {
  const { Credentials } = post;
  return {
    ...post,
    Credentials: Credentials ? Credentials.split(CREDENTIAL_SEPARATOR) : [],
  };
}

export class PostsResource extends BaseResource {
  async get(id: string, params?: PostGetParams, options?: CallOptions): Promise<Post> {
    const response = await this.send<{ Post: SentPost; Stats?: PostStats; Postlogs?: Postlog[] }>(
      'GET',
      path`/post/${id}`,
      { query: params },
      options,
    );
    const post = toPost(unwrap(response, 'Post'));
    const { Stats, Postlogs } = response.body;
    return { ...post, ...(Stats && { Stats }), ...(Postlogs && { Postlogs }) };
  }

  async list(params?: PostListParams, options?: CallOptions): Promise<PaginatedApiResponse<Post>> {
    const response = await this.send<PaginatedApiResponse<SentPost>>(
      'GET',
      path`/post`,
      { query: params },
      options,
    );
    return { ...response.body, Items: unwrapList(response, 'Items').map(toPost) };
  }

  async *listAll(
    params?: Omit<PostListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Post, void, undefined> {
    for await (const post of this.autoPaginate<SentPost>(path`/post`, params, options)) {
      yield toPost(post);
    }
  }

  async create(params: CreatePostParams, options?: CallOptions): Promise<Post> {
    return toPost(
      await this.field<{ Post: SentPost }>('POST', path`/post`, 'Post', { body: params }, options),
    );
  }

  async update(id: string, params: UpdatePostParams, options?: CallOptions): Promise<Post> {
    const body = params.firstComment === null ? { ...params, firstComment: 'null' } : { ...params };
    return toPost(
      await this.field<{ Post: SentPost }>('POST', path`/post/${id}`, 'Post', { body }, options),
    );
  }

  async changeCampaign(
    id: string,
    params: ChangePostCampaignParams,
    options?: CallOptions,
  ): Promise<Post> {
    return toPost(
      await this.field<{ Post: SentPost }>(
        'POST',
        path`/post/${id}/change-campaign`,
        'Post',
        { body: params },
        options,
      ),
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/post/${id}`, undefined, options);
  }
}

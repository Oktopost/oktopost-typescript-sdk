import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { unwrap, unwrapList } from '../../http/unwrap.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import { toMessageListItem, type SentMessageListItem } from './messages.js';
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

type SentPost = Omit<Post, 'Credentials' | 'Message' | 'Playlists'> & {
  Credentials: string;
  Message?: SentMessageListItem;
  Playlists?: string | string[] | null;
};

// `GET /post` joins the profile ids with `,` (GROUP_CONCAT in QueryPosts) and every other answer
// joins them with `|` (Post::getData, PostMapper), so the ids are split on both.
const CREDENTIAL_SEPARATOR = /[,|]/;

// `GET /post` sends the stored JSON column; the other answers send Post::getPlaylists(), which
// reads an empty column as null and a value that is not valid JSON as no playlists. A playlist
// array with keys is stored as a JSON object (Post::setPlaylists), read here as no playlists too.
function parsePlaylists(sent: string | string[] | null): string[] | null {
  if (typeof sent !== 'string') {
    return sent;
  }
  if (!sent) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(sent);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toPost(sent: SentPost): Post {
  const { Message, Playlists, ...post } = sent;
  return {
    ...post,
    Credentials: post.Credentials ? post.Credentials.split(CREDENTIAL_SEPARATOR) : [],
    ...(Message && { Message: toMessageListItem(Message) }),
    ...(Playlists !== undefined && { Playlists: parsePlaylists(Playlists) }),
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

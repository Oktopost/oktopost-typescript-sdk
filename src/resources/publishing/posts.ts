import { BaseResource } from '../base-resource.js';
import { extendParams } from '../extend-params.js';
import { checkPlainObject, type CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { unwrap } from '../../http/unwrap.js';
import type { Page } from '../../types/common.js';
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

// `GET /post` joins the profile ids with `,` and every other answer joins them with `|`, so the ids
// are split on both.
const CREDENTIAL_SEPARATOR = /[,|]/;

// `GET /post` sends the stored JSON text; the other answers send it parsed, and read an empty value
// as null and one that is not valid JSON as no playlists. A playlist array with keys is stored as a
// JSON object, read here as no playlists too.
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

  async list(params?: PostListParams, options?: CallOptions): Promise<Page<Post>> {
    const page = await this.page<Page<SentPost>>('GET', path`/post`, { query: params }, options);
    return { ...page, Items: page.Items.map(toPost) };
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
    const postPath = path`/post/${id}`;
    checkPlainObject(params, 'params', `POST ${postPath}`);
    const body =
      params.firstComment === null ? extendParams(params, { firstComment: 'null' }) : params;
    return toPost(
      await this.field<{ Post: SentPost }>('POST', postPath, 'Post', { body }, options),
    );
  }

  /**
   * Moves the post, sent or not. Its message is copied to the new campaign, so `MessageId` changes.
   */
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

  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/post/${id}`, undefined, options);
  }
}

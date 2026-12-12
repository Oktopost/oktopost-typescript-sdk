import { BaseResource } from '../base-resource.js';
import { sendEmptyList, toMap } from '../empty-values.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
import type {
  Story,
  StoryListItem,
  StoryListParams,
  CreateStoryParams,
  UpdateStoryParams,
} from '../../types/advocacy.js';

type StoryMap = 'Messages' | 'Media' | 'Topics';

/** The API sends `[]` for an empty map, and for the post of a story that is not a repost. */
type SentStory = Omit<Story, StoryMap | 'Postlog'> & {
  [K in StoryMap | 'Postlog']: NonNullable<Story[K]> | [];
};

function toStory({ Messages, Media, Topics, Postlog, ...story }: SentStory): Story {
  return {
    ...story,
    Messages: toMap(Messages),
    Media: toMap(Media),
    Topics: toMap(Topics),
    Postlog: Array.isArray(Postlog) ? null : Postlog,
  };
}

export class StoriesResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<Story> {
    return toStory(
      await this.field<{ Item: SentStory }>('GET', path`/story/${id}`, 'Item', undefined, options),
    );
  }

  /** `Count` is the number of stories on the page; `Offset` is always `0`. */
  async list(
    params?: StoryListParams,
    options?: CallOptions,
  ): Promise<Page<StoryListItem> & { Count: number; Offset: number }> {
    return this.page<Page<StoryListItem> & { Count: number; Offset: number }>(
      'GET',
      path`/story`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<StoryListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<StoryListItem, void, undefined> {
    yield* this.autoPaginate<StoryListItem>(path`/story`, params, options);
  }

  async create(params: CreateStoryParams, options?: CallOptions): Promise<Story> {
    return toStory(
      await this.field<{ Item: SentStory }>(
        'POST',
        path`/story`,
        'Item',
        { body: sendEmptyList(params, 'tags') },
        options,
      ),
    );
  }

  /**
   * Keeps every value left out, except with `link`: send `title` and `description` too, or the
   * texts of the page replace them.
   */
  async update(id: string, params: UpdateStoryParams, options?: CallOptions): Promise<Story> {
    return toStory(
      await this.field<{ Item: SentStory }>(
        'POST',
        path`/story/${id}`,
        'Item',
        { body: sendEmptyList(params, 'tags') },
        options,
      ),
    );
  }

  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/story/${id}`, undefined, options);
  }
}

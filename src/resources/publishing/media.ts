import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
import type {
  MediaItem,
  MediaListItem,
  MediaListParams,
  CreateMediaParams,
  UpdateMediaParams,
} from '../../types/publishing.js';

export class MediaResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<MediaItem> {
    return this.field<{ Media: MediaItem }>('GET', path`/media/${id}`, 'Media', undefined, options);
  }

  async list(params?: MediaListParams, options?: CallOptions): Promise<Page<MediaListItem>> {
    return this.page<Page<MediaListItem>>('GET', path`/media`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<MediaListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<MediaListItem, void, undefined> {
    yield* this.autoPaginate<MediaListItem>(path`/media`, params, options);
  }

  async create(params: CreateMediaParams, options?: CallOptions): Promise<MediaItem> {
    return this.field<{ Media: MediaItem }>(
      'POST',
      path`/media`,
      'Media',
      { body: params },
      options,
    );
  }

  /** Send `folderId` only to move the media to another folder. */
  async update(id: string, params: UpdateMediaParams, options?: CallOptions): Promise<MediaItem> {
    return this.field<{ Media: MediaItem }>(
      'POST',
      path`/media/${id}`,
      'Media',
      { body: params },
      options,
    );
  }

  /**
   * Deletes the file too, even when a story, a board or a comment uses it. Media that a message
   * uses is archived instead, and the message keeps it.
   */
  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/media/${id}`, undefined, options);
  }
}

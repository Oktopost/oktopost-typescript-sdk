import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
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

  async list(
    params?: MediaListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<MediaListItem>> {
    return this.body<PaginatedApiResponse<MediaListItem>>(
      'GET',
      path`/media`,
      { query: params },
      options,
    );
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

  /** Moves the media to a folder, or to the root with `folderId: ''`. */
  async update(id: string, params: UpdateMediaParams, options?: CallOptions): Promise<MediaItem> {
    return this.field<{ Media: MediaItem }>(
      'POST',
      path`/media/${id}`,
      'Media',
      { body: params },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/media/${id}`, undefined, options);
  }
}

import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  MediaItem,
  MediaListItem,
  MediaListParams,
  CreateMediaParams,
} from '../../types/publishing.js';

export class MediaResource extends BaseResource {
  async get(id: string): Promise<MediaItem> {
    return this.field<{ Media: MediaItem }>('GET', path`/media/${id}`, 'Media');
  }

  async list(params?: MediaListParams): Promise<PaginatedApiResponse<MediaListItem>> {
    return this.body<PaginatedApiResponse<MediaListItem>>('GET', path`/media`, { query: params });
  }

  async *listAll(
    params?: Omit<MediaListParams, '_page' | '_count'>,
  ): AsyncGenerator<MediaListItem, void, undefined> {
    yield* this.autoPaginate<MediaListItem>(path`/media`, params);
  }

  async create(params: CreateMediaParams): Promise<MediaItem> {
    return this.field<{ Media: MediaItem }>('POST', path`/media`, 'Media', { body: params });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/media/${id}`);
  }
}

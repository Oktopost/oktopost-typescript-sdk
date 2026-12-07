import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type {
  Upload,
  UploadListParams,
  CreateUploadParams,
  VideoValidation,
} from '../../types/publishing.js';

export class UploadsResource extends BaseResource {
  async get(id: string): Promise<Upload> {
    return this.field<{ Upload: Upload }>('GET', path`/upload/${id}`, 'Upload');
  }

  async list(params?: UploadListParams): Promise<PaginatedApiResponse<Upload>> {
    return this.body<PaginatedApiResponse<Upload>>('GET', path`/upload`, { query: params });
  }

  async *listAll(
    params?: Omit<UploadListParams, '_page' | '_count'>,
  ): AsyncGenerator<Upload, void, undefined> {
    yield* this.autoPaginate<Upload>(path`/upload`, params);
  }

  async create(params: CreateUploadParams): Promise<Upload> {
    return this.field<{ Upload: Upload }>('POST', path`/upload`, 'Upload', { body: params });
  }

  async validateVideo(mediaId: string): Promise<Record<string, VideoValidation>> {
    return this.field<{ Validations: Record<string, VideoValidation> }>(
      'GET',
      path`/video-validate/${mediaId}`,
      'Validations',
    );
  }
}

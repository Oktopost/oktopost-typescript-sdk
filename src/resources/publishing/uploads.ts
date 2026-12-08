import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type {
  Upload,
  UploadListParams,
  CreateUploadParams,
  VideoValidation,
} from '../../types/publishing.js';

export class UploadsResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<Upload> {
    return this.field<{ Upload: Upload }>('GET', path`/upload/${id}`, 'Upload', undefined, options);
  }

  async list(
    params?: UploadListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<Upload>> {
    return this.body<PaginatedApiResponse<Upload>>(
      'GET',
      path`/upload`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<UploadListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Upload, void, undefined> {
    yield* this.autoPaginate<Upload>(path`/upload`, params, options);
  }

  async create(params: CreateUploadParams, options?: CallOptions): Promise<Upload> {
    return this.field<{ Upload: Upload }>(
      'POST',
      path`/upload`,
      'Upload',
      { body: params },
      options,
    );
  }

  async validateVideo(
    mediaId: string,
    options?: CallOptions,
  ): Promise<Record<string, VideoValidation>> {
    return this.field<{ Validations: Record<string, VideoValidation> }>(
      'GET',
      path`/video-validate/${mediaId}`,
      'Validations',
      undefined,
      options,
    );
  }
}

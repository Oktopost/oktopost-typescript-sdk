import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { OktopostApiError } from '../../http/errors.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type {
  Upload,
  UploadListParams,
  CreateUploadParams,
  VideoValidation,
} from '../../types/publishing.js';

type SentVideoValidation = Omit<VideoValidation, 'errors'> & {
  errors: VideoValidation['errors'] | [];
};

// The API answers a video it is still processing with HTTP 400 and this one message
// (VideoValidateController::getAction).
const STILL_PROCESSING = 'Please try again later';

function isStillProcessing(error: unknown): boolean {
  return error instanceof OktopostApiError && error.message === STILL_PROCESSING;
}

// The API runs urldecode() on `source` once more after PHP has decoded the query string
// (UploadController::indexAction), and urldecode() changes only `%xx` and `+`.
const URLDECODE_ESCAPES: Record<string, string> = { '%': '%25', '+': '%2B' };

function toUploadQuery<P extends { source?: string }>(params: P | undefined): P | undefined {
  if (params?.source === undefined) {
    return params;
  }
  return { ...params, source: params.source.replace(/[%+]/g, (char) => URLDECODE_ESCAPES[char]) };
}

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
      { query: toUploadQuery(params) },
      options,
    );
  }

  async *listAll(
    params?: Omit<UploadListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Upload, void, undefined> {
    yield* this.autoPaginate<Upload>(path`/upload`, toUploadQuery(params), options);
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

  /**
   * Checks the video against each network's rules, keyed by network. Resolves to `null` while the
   * video is still being processed: ask again later.
   */
  async validateVideo(
    mediaId: string,
    options?: CallOptions,
  ): Promise<Record<string, VideoValidation> | null> {
    let validations: Record<string, SentVideoValidation>;
    try {
      validations = await this.field<{ Validations: Record<string, SentVideoValidation> }>(
        'GET',
        path`/video-validate/${mediaId}`,
        'Validations',
        undefined,
        options,
      );
    } catch (error) {
      if (isStillProcessing(error)) {
        return null;
      }
      throw error;
    }
    return Object.fromEntries(
      Object.entries(validations).map(([network, validation]) => [
        network,
        { ...validation, errors: Array.isArray(validation.errors) ? {} : validation.errors },
      ]),
    );
  }
}

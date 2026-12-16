import { BaseResource } from '../base-resource.js';
import { toMap } from '../empty-values.js';
import { extendParams } from '../extend-params.js';
import type { CallOptions } from '../../http/base-client.js';
import { OktopostApiError, OktopostArgumentError } from '../../http/errors.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
import type {
  Upload,
  UploadListParams,
  CreateUploadParams,
  VideoValidation,
} from '../../types/publishing.js';

type SentVideoValidation = Omit<VideoValidation, 'errors'> & {
  errors: VideoValidation['errors'] | [];
};

// The API answers a video it is still processing with HTTP 400 and this one message.
const STILL_PROCESSING = 'Please try again later';

function isStillProcessing(error: unknown): boolean {
  return (
    error instanceof OktopostApiError &&
    error.statusCode === 400 &&
    Array.isArray(error.errors) &&
    error.errors.length === 1 &&
    error.errors[0] === STILL_PROCESSING
  );
}

// The API decodes `source` once more after the query string has been decoded, which changes only
// `%xx` and `+`.
const SECOND_DECODE_ESCAPES: Record<string, string> = { '%': '%25', '+': '%2B' };

function toUploadQuery<P extends { source?: string }>(params: P | undefined): P | undefined {
  if (params?.source == null) {
    return params;
  }
  if (typeof params.source !== 'string') {
    throw new OktopostArgumentError('Cannot send params.source of GET /upload: pass a string');
  }
  return extendParams(params, {
    source: params.source.replace(/[%+]/g, (char) => SECOND_DECODE_ESCAPES[char]),
  });
}

export class UploadsResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<Upload> {
    return this.field<{ Upload: Upload }>('GET', path`/upload/${id}`, 'Upload', undefined, options);
  }

  async list(params?: UploadListParams, options?: CallOptions): Promise<Page<Upload>> {
    return this.page<Page<Upload>>('GET', path`/upload`, { query: toUploadQuery(params) }, options);
  }

  async *listAll(
    params?: Omit<UploadListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Upload, void, undefined> {
    yield* this.autoPaginate<Upload>(path`/upload`, toUploadQuery(params), options);
  }

  /**
   * Starts the download of the file into the media library and resolves at once. Poll `get()` until
   * `MediaId` is set; give up when `Status` is `failed`, or after a time limit of your own.
   */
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
        { ...validation, errors: toMap(validation.errors) },
      ]),
    );
  }
}

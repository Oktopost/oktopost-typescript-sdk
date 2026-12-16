import { BaseResource } from '../base-resource.js';
import { extendParams } from '../extend-params.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
import type { Folder, FolderListParams, CreateFolderParams } from '../../types/media.js';

export class FoldersResource extends BaseResource {
  /** Without `folderId`, the folders at the root of the media library. */
  async list(params?: FolderListParams, options?: CallOptions): Promise<Page<Folder>> {
    return this.page<Page<Folder>>(
      'GET',
      path`/media-folder`,
      { query: folderQuery(params) },
      options,
    );
  }

  async *listAll(
    params?: Omit<FolderListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Folder, void, undefined> {
    yield* this.autoPaginate<Folder>(path`/media-folder`, folderQuery(params), options);
  }

  async get(id: string, options?: CallOptions): Promise<Folder> {
    return this.field<{ Folder: Folder }>(
      'GET',
      path`/media-folder/${id}`,
      'Folder',
      undefined,
      options,
    );
  }

  async create(params: CreateFolderParams, options?: CallOptions): Promise<Folder> {
    return this.field<{ Folder: Folder }>(
      'POST',
      path`/media-folder`,
      'Folder',
      { body: params },
      options,
    );
  }

  async rename(id: string, name: string, options?: CallOptions): Promise<Folder> {
    return this.field<{ Folder: Folder }>(
      'POST',
      path`/media-folder/${id}`,
      'Folder',
      { body: { name } },
      options,
    );
  }

  /**
   * Also deletes the folders inside it, at every level, and all the media in it and in them, media
   * that messages use included.
   */
  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/media-folder/${id}`, undefined, options);
  }
}

// The API sorts ascending for any `orderDir` but an empty string or `0`, `desc` included, and
// descending without one.
function folderQuery<P extends Pick<FolderListParams, 'orderDir'>>(params: P | undefined) {
  const descending = String(params?.orderDir).toLowerCase() === 'desc';
  return extendParams(params, { orderDir: descending ? undefined : params?.orderDir });
}

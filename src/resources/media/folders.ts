import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type { Folder, FolderListParams, CreateFolderParams } from '../../types/media.js';

export class FoldersResource extends BaseResource {
  async list(
    params?: FolderListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<Folder>> {
    return this.body<PaginatedApiResponse<Folder>>(
      'GET',
      path`/media-folder`,
      { query: params },
      options,
    );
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

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/media-folder/${id}`, undefined, options);
  }
}

import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type { Folder, FolderListParams, CreateFolderParams } from '../../types/media.js';

export class FoldersResource extends BaseResource {
  async list(params?: FolderListParams): Promise<PaginatedApiResponse<Folder>> {
    return this.body<PaginatedApiResponse<Folder>>('GET', path`/media-folder`, { query: params });
  }

  async get(id: string): Promise<Folder> {
    return this.field<{ Folder: Folder }>('GET', path`/media-folder/${id}`, 'Folder');
  }

  async create(params: CreateFolderParams): Promise<Folder> {
    return this.field<{ Folder: Folder }>('POST', path`/media-folder`, 'Folder', { body: params });
  }

  async rename(id: string, name: string): Promise<Folder> {
    return this.field<{ Folder: Folder }>('POST', path`/media-folder/${id}`, 'Folder', {
      body: { name },
    });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/media-folder/${id}`);
  }
}

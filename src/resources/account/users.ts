import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  User,
  UserListItem,
  UserListParams,
  CreateUserParams,
  UpdateUserParams,
} from '../../types/account.js';

export class UsersResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<User> {
    return this.field<{ User: User }>('GET', path`/user/${id}`, 'User', undefined, options);
  }

  async list(
    params?: UserListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<UserListItem>> {
    return this.body<PaginatedApiResponse<UserListItem>>(
      'GET',
      path`/user`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<UserListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<UserListItem, void, undefined> {
    yield* this.autoPaginate<UserListItem>(path`/user`, params, options);
  }

  async create(params: CreateUserParams, options?: CallOptions): Promise<User> {
    return this.field<{ User: User }>('POST', path`/user`, 'User', { body: params }, options);
  }

  async update(id: string, params: UpdateUserParams, options?: CallOptions): Promise<User> {
    return this.field<{ User: User }>('POST', path`/user/${id}`, 'User', { body: params }, options);
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/user/${id}`, undefined, options);
  }
}

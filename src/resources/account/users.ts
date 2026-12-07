import { BaseResource } from '../base-resource.js';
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
  async get(id: string): Promise<User> {
    return this.field<{ User: User }>('GET', path`/user/${id}`, 'User');
  }

  async list(params?: UserListParams): Promise<PaginatedApiResponse<UserListItem>> {
    return this.body<PaginatedApiResponse<UserListItem>>('GET', path`/user`, { query: params });
  }

  async *listAll(
    params?: Omit<UserListParams, '_page' | '_count'>,
  ): AsyncGenerator<UserListItem, void, undefined> {
    yield* this.autoPaginate<UserListItem>(path`/user`, params);
  }

  async create(params: CreateUserParams): Promise<User> {
    return this.field<{ User: User }>('POST', path`/user`, 'User', { body: params });
  }

  async update(id: string, params: UpdateUserParams): Promise<User> {
    return this.field<{ User: User }>('POST', path`/user/${id}`, 'User', { body: params });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/user/${id}`);
  }
}

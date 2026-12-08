import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { unwrapList } from '../../http/unwrap.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type { Team, CreateTeamParams, UpdateTeamParams } from '../../types/account.js';

export class TeamsResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<Team> {
    return this.field<{ Team: Team }>('GET', path`/team/${id}`, 'Team', undefined, options);
  }

  /** Every team the API user can see, in one response: the API does not page this list. */
  async list(options?: CallOptions): Promise<PaginatedApiResponse<Team>> {
    return this.body<PaginatedApiResponse<Team>>('GET', path`/team`, undefined, options);
  }

  async *listAll(options?: CallOptions): AsyncGenerator<Team, void, undefined> {
    yield* unwrapList(
      await this.send<PaginatedApiResponse<Team>>('GET', path`/team`, undefined, options),
      'Items',
    );
  }

  async create(params: CreateTeamParams, options?: CallOptions): Promise<Team> {
    return this.field<{ Team: Team }>('POST', path`/team`, 'Team', { body: params }, options);
  }

  async update(id: string, params: UpdateTeamParams, options?: CallOptions): Promise<Team> {
    return this.field<{ Team: Team }>('POST', path`/team/${id}`, 'Team', { body: params }, options);
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/team/${id}`, undefined, options);
  }
}

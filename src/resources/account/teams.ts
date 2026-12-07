import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type { Team, CreateTeamParams, UpdateTeamParams } from '../../types/account.js';

export class TeamsResource extends BaseResource {
  async get(id: string): Promise<Team> {
    return this.field<{ Team: Team }>('GET', path`/team/${id}`, 'Team');
  }

  async list(): Promise<PaginatedApiResponse<Team>> {
    return this.body<PaginatedApiResponse<Team>>('GET', path`/team`);
  }

  async *listAll(): AsyncGenerator<Team, void, undefined> {
    yield* this.autoPaginate<Team>(path`/team`);
  }

  async create(params: CreateTeamParams): Promise<Team> {
    return this.field<{ Team: Team }>('POST', path`/team`, 'Team', { body: params });
  }

  async update(id: string, params: UpdateTeamParams): Promise<Team> {
    return this.field<{ Team: Team }>('POST', path`/team/${id}`, 'Team', { body: params });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/team/${id}`);
  }
}

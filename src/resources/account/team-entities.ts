import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse } from '../../types/common.js';
import type { Team, AddTeamEntitiesParams, RemoveTeamEntitiesParams } from '../../types/account.js';

export class TeamEntitiesResource extends BaseResource {
  async list(entityId: string): Promise<Team[]> {
    return this.field<{ Items: Team[] }>('GET', path`/team-entity/${entityId}`, 'Items');
  }

  async add(entityId: string, params: AddTeamEntitiesParams): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('POST', path`/team-entity/${entityId}`, { body: params });
  }

  async remove(entityId: string, params: RemoveTeamEntitiesParams): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/team-entity/${entityId}`, {
      query: params,
    });
  }
}

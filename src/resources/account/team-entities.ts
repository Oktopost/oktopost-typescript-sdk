import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse } from '../../types/common.js';
import type { Team, AddTeamEntitiesParams, RemoveTeamEntitiesParams } from '../../types/account.js';

export class TeamEntitiesResource extends BaseResource {
  async list(entityId: string, options?: CallOptions): Promise<Team[]> {
    return this.field<{ Items: Team[] }>(
      'GET',
      path`/team-entity/${entityId}`,
      'Items',
      undefined,
      options,
    );
  }

  async add(
    entityId: string,
    params: AddTeamEntitiesParams,
    options?: CallOptions,
  ): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'POST',
      path`/team-entity/${entityId}`,
      { body: params },
      options,
    );
  }

  async remove(
    entityId: string,
    params: RemoveTeamEntitiesParams,
    options?: CallOptions,
  ): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'DELETE',
      path`/team-entity/${entityId}`,
      { query: params },
      options,
    );
  }
}

import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type {
  Team,
  CreateTeamEntitiesParams,
  DeleteTeamEntitiesParams,
} from '../../types/account.js';

/** `entityId` is the id of a campaign, a user, a board, a workflow or a social profile. */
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

  /** Adds the entity to the teams in `teamIds`. */
  async create(
    entityId: string,
    params: CreateTeamEntitiesParams,
    options?: CallOptions,
  ): Promise<void> {
    await this.send('POST', path`/team-entity/${entityId}`, { body: params }, options);
  }

  /** Removes the entity from the teams in `teamIds`. */
  async delete(
    entityId: string,
    params: DeleteTeamEntitiesParams,
    options?: CallOptions,
  ): Promise<void> {
    await this.send('DELETE', path`/team-entity/${entityId}`, { query: params }, options);
  }
}

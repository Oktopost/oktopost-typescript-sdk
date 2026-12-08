import { BaseResource } from '../base-resource.js';
import type { ApiResponse, CallOptions } from '../../http/base-client.js';
import { path, requireId } from '../../http/path.js';
import { unwrapList } from '../../http/unwrap.js';
import type { Page } from '../../types/common.js';
import type {
  Advocate,
  AdvocateListItem,
  AdvocateListParams,
  AdvocateListAllParams,
  AdvocateGetParams,
  InviteAdvocateParams,
  InviteAdvocatesResponse,
  BulkInviteAdvocatesParams,
  BulkInviteAdvocatesResponse,
  UpdateAdvocateParams,
  BulkUpdateAdvocatesParams,
  BulkUpdateAdvocatesResponse,
  BoardCustomField,
} from '../../types/advocacy.js';

// The API sends Errors only when it refused an entry (AdvocateController::respondBulkResult).
type SentBulkResult = Pick<BulkUpdateAdvocatesResponse, 'Users'> & {
  Errors?: BulkUpdateAdvocatesResponse['Errors'];
};

function toBulkResult(response: ApiResponse<SentBulkResult>): BulkUpdateAdvocatesResponse {
  return { Users: unwrapList(response, 'Users'), Errors: response.body.Errors ?? [] };
}

export class AdvocatesResource extends BaseResource {
  async get(id: string, params?: AdvocateGetParams, options?: CallOptions): Promise<Advocate> {
    return this.field<{ Advocate: Advocate }>(
      'GET',
      path`/advocate/${id}`,
      'Advocate',
      { query: params },
      options,
    );
  }

  async list(params?: AdvocateListParams, options?: CallOptions): Promise<Page<AdvocateListItem>> {
    return this.page<Page<AdvocateListItem>>('GET', path`/advocate`, { query: params }, options);
  }

  async *listAll(
    params?: AdvocateListAllParams,
    options?: CallOptions,
  ): AsyncGenerator<AdvocateListItem, void, undefined> {
    yield* this.autoPaginate<AdvocateListItem>(path`/advocate`, params, options);
  }

  async invite(
    params: InviteAdvocateParams,
    options?: CallOptions,
  ): Promise<InviteAdvocatesResponse> {
    const response = await this.send<InviteAdvocatesResponse>(
      'POST',
      path`/advocate`,
      { body: params },
      options,
    );
    return { Users: unwrapList(response, 'Users') };
  }

  async bulkInvite(
    params: BulkInviteAdvocatesParams,
    options?: CallOptions,
  ): Promise<BulkInviteAdvocatesResponse> {
    return toBulkResult(
      await this.send<SentBulkResult>('POST', path`/advocate/bulk`, { body: params }, options),
    );
  }

  /**
   * Changes a board advocate's role, custom field answers, or both, and returns the advocate. The
   * API saves the role before the answers: when it then fails to save them, the call rejects with
   * a 400 and the role is changed all the same.
   */
  async update(id: string, params: UpdateAdvocateParams, options?: CallOptions): Promise<Advocate> {
    return this.field<{ Advocate: Advocate }>(
      'POST',
      path`/advocate/${id}`,
      'Advocate',
      { body: params },
      options,
    );
  }

  /**
   * Updates up to 100 advocates of a board; the entries the API refuses come back in `Errors`. An
   * entry refused with "Role updated, but failed to update custom fields" has its new role. When
   * the call rejects after the API started saving, some advocates may already be updated.
   */
  async bulkUpdate(
    params: BulkUpdateAdvocatesParams,
    options?: CallOptions,
  ): Promise<BulkUpdateAdvocatesResponse> {
    return toBulkResult(
      await this.send<SentBulkResult>(
        'POST',
        path`/advocate/bulk-update`,
        { body: params },
        options,
      ),
    );
  }

  /** The custom fields of a board, with their options: the ids `customFields` takes. */
  async listCustomFields(boardId: string, options?: CallOptions): Promise<BoardCustomField[]> {
    return this.field<{ CustomFields: BoardCustomField[] }>(
      'GET',
      path`/advocate/custom-fields`,
      'CustomFields',
      { query: { boardId: requireId(boardId, 'send boardId of GET /advocate/custom-fields') } },
      options,
    );
  }

  async delete(id: string, boardId: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/advocate/${id}`, { query: { boardId } }, options);
  }
}

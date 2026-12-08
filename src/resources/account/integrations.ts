import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { OktopostError } from '../../http/errors.js';
import { path, requireId } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  CreateIntegrationParams,
  Integration,
  IntegrationActionResult,
  IntegrationListItem,
  IntegrationListParams,
  UpdateIntegrationParams,
} from '../../types/account.js';

/** The integrations of the account, such as its CRM, and the actions they run. */
export class IntegrationsResource extends BaseResource {
  /** Without `type`, the integrations of every type the API serves; `deleted` ones are left out. */
  async list(
    params?: IntegrationListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<IntegrationListItem>> {
    return this.body<PaginatedApiResponse<IntegrationListItem>>(
      'GET',
      path`/integration`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<IntegrationListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<IntegrationListItem, void, undefined> {
    yield* this.autoPaginate<IntegrationListItem>(path`/integration`, params, options);
  }

  async get(
    id: string,
    params?: { withAssets?: 0 | 1 },
    options?: CallOptions,
  ): Promise<Integration> {
    return this.field<{ Integration: Integration }>(
      'GET',
      path`/integration/${id}`,
      'Integration',
      { query: params },
      options,
    );
  }

  /** Fails with a 400 when the account's plan does not allow another integration of this type. */
  async create(params: CreateIntegrationParams, options?: CallOptions): Promise<Integration> {
    const { settings, ...fields } = params;
    return this.field<{ Integration: Integration }>(
      'POST',
      path`/integration`,
      'Integration',
      { body: { ...settings, ...fields } },
      options,
    );
  }

  async update(
    id: string,
    params: UpdateIntegrationParams,
    options?: CallOptions,
  ): Promise<Integration> {
    const { settings, ...fields } = params;
    return this.field<{ Integration: Integration }>(
      'POST',
      path`/integration/${id}`,
      'Integration',
      { body: { ...settings, ...fields } },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/integration/${id}`, undefined, options);
  }

  /**
   * Runs an action of an integration, such as `lead.create` on a Salesforce integration, and
   * resolves to what the action returned. `payload` is sent as JSON.
   *
   * How it fails:
   * - 400, `OktopostApiError`: the action was refused, and the message says why. The API refuses
   *   it when the integration is not `valid` or `enabled`, when its type does not support the
   *   action, or when the payload does not fit the action; the CRM's own refusal of the call also
   *   comes as a 400.
   * - 401, `OktopostAuthError`: the integration could not sign in to the CRM, for example because
   *   its token expired. The client's API key is fine; the integration needs to be connected again.
   * - 404, `OktopostNotFoundError`: the account has no integration with this id.
   * - 500: anything else. It does not say whether the action ran, so the client does not send the
   *   call again unless `retryWritesOnServerError` is set.
   */
  async executeAction(
    id: string,
    actionName: string,
    payload: Record<string, unknown> = {},
    options?: CallOptions,
  ): Promise<IntegrationActionResult> {
    return this.field<{ IntegrationAction: IntegrationActionResult }>(
      'POST',
      path`/integration-action`,
      'IntegrationAction',
      {
        body: {
          id: requireId(id, 'send id of POST /integration-action'),
          actionName,
          payload: encodePayload(payload),
        },
      },
      options,
    );
  }
}

function encodePayload(payload: Record<string, unknown>): string {
  try {
    return JSON.stringify(payload);
  } catch (error) {
    throw new OktopostError(
      `Cannot send payload of POST /integration-action as JSON: ${error instanceof Error ? error.message : String(error)}`,
      undefined,
      { cause: error },
    );
  }
}

import { BaseResource } from '../base-resource.js';
import { toMap } from '../empty-values.js';
import { checkPlainObject, encodeJson, type CallOptions } from '../../http/base-client.js';
import { path, requireId } from '../../http/path.js';
import type { Page } from '../../types/common.js';
import type {
  CreateIntegrationParams,
  Integration,
  IntegrationActionResult,
  IntegrationGetParams,
  IntegrationListItem,
  IntegrationListParams,
  UpdateIntegrationParams,
} from '../../types/account.js';

type SentIntegration = Omit<Integration, 'AuthData'> & { AuthData?: Integration['AuthData'] | [] };

function toIntegration({ AuthData, ...integration }: SentIntegration): Integration {
  return { ...integration, ...(AuthData !== undefined && { AuthData: toMap(AuthData) }) };
}

function integrationBody(
  params: CreateIntegrationParams | UpdateIntegrationParams,
  request: string,
): object {
  checkPlainObject(params, 'params', request);
  const { settings, ...fields } = params;
  if (settings != null) checkPlainObject(settings, 'params.settings', request);
  return { ...settings, ...fields };
}

/** The integrations of the account, such as its CRM, and the actions they run. */
export class IntegrationsResource extends BaseResource {
  /** Leaves out deleted integrations. To list Slack integrations, pass `type: 'slack'`. */
  async list(
    params?: IntegrationListParams,
    options?: CallOptions,
  ): Promise<Page<IntegrationListItem>> {
    return this.page<Page<IntegrationListItem>>(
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
    params?: IntegrationGetParams,
    options?: CallOptions,
  ): Promise<Integration> {
    return toIntegration(
      await this.field<{ Integration: SentIntegration }>(
        'GET',
        path`/integration/${id}`,
        'Integration',
        { query: params },
        options,
      ),
    );
  }

  /** Fails with a 400 when the account's plan does not allow another integration of this type. */
  async create(params: CreateIntegrationParams, options?: CallOptions): Promise<Integration> {
    return toIntegration(
      await this.field<{ Integration: SentIntegration }>(
        'POST',
        path`/integration`,
        'Integration',
        { body: integrationBody(params, 'POST /integration') },
        options,
      ),
    );
  }

  /**
   * Only for an integration of a type that `create()` takes: the API answers 400 for the other types
   * in `IntegrationType`, such as a CRM, also when only `state` changes.
   */
  async update(
    id: string,
    params: UpdateIntegrationParams,
    options?: CallOptions,
  ): Promise<Integration> {
    const integrationPath = path`/integration/${id}`;
    return toIntegration(
      await this.field<{ Integration: SentIntegration }>(
        'POST',
        integrationPath,
        'Integration',
        { body: integrationBody(params, `POST ${integrationPath}`) },
        options,
      ),
    );
  }

  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/integration/${id}`, undefined, options);
  }

  /**
   * Runs an action of an integration, such as `lead.create` on a Salesforce integration, and
   * resolves to what the action returned. `payload` is sent as JSON.
   *
   * How it fails:
   * - 400, `OktopostApiError`: the action was refused, and the message says why. The API refuses
   *   it when the integration is not `valid` or `enabled`, when its type does not support the
   *   action, or when the payload does not fit the action. The CRM's own refusal of the call and a
   *   failed sign-in to the CRM also come as a 400; after a failed sign-in, connect the integration
   *   again in Oktopost.
   * - 404, `OktopostNotFoundError`: the account has no integration with this id.
   * - 500: anything else. It does not say whether the action ran, so the client does not send the
   *   call again unless `retryWritesOnServerError` is set.
   */
  async executeAction(
    id: string,
    actionName: string,
    payload: object = {},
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
          payload: encodeJson(payload, 'payload', 'POST /integration-action'),
        },
      },
      options,
    );
  }
}

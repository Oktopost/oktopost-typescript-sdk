import { BaseResource } from '../base-resource.js';
import { extendParams } from '../extend-params.js';
import type { CallOptions } from '../../http/base-client.js';
import { OktopostArgumentError } from '../../http/errors.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
import type { WebhookLogEntry, WebhookLogListParams, WebhookLogOrder } from '../../types/events.js';

const TIE_BREAKERS = ['created,0', 'id,0'];

export class WebhookLogResource extends BaseResource {
  /**
   * One entry per payload and attempt, newest first: a payload that failed and was sent again has
   * an entry for each attempt, all with the same `WebhookPayloadId`. Fails with a 404 for an
   * unknown webhook.
   */
  async list(
    webhookId: string,
    params?: WebhookLogListParams,
    options?: CallOptions,
  ): Promise<Page<WebhookLogEntry>> {
    return this.page<Page<WebhookLogEntry>>(
      'GET',
      path`/webhook-log/${webhookId}`,
      { query: params },
      options,
    );
  }

  /**
   * Yields every entry, sorted by `_order` and then by `created,0` and `id,0`, each unless `_order`
   * already names it. Without them the order of tied entries could change from page to page, and an
   * entry could be skipped or yielded twice: the entries of one delivery share `Created`, and keys
   * such as `responseCode` tie on many entries.
   */
  async *listAll(
    webhookId: string,
    params?: Omit<WebhookLogListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<WebhookLogEntry, void, undefined> {
    yield* this.autoPaginate<WebhookLogEntry>(
      path`/webhook-log/${webhookId}`,
      extendParams(params, { _order: withTieBreakers(params?._order) }),
      options,
    );
  }
}

function withTieBreakers(order: WebhookLogOrder | undefined): string {
  if (order != null && typeof order !== 'string') {
    throw new OktopostArgumentError('Cannot send params._order of GET /webhook-log: pass a string');
  }
  const fields = order ? order.split('|') : [];
  const named = new Set(fields.map((field) => field.split(',')[0]));
  const missing = TIE_BREAKERS.filter((field) => !named.has(field.split(',')[0]));
  return [...fields, ...missing].join('|');
}

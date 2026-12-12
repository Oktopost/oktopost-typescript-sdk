import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { unwrap, unwrapList } from '../../http/unwrap.js';
import type { WebhookEventSample } from '../../types/events.js';

/** The events a new webhook may subscribe to, and a sample payload of each. */
export class WebhookEventsResource extends BaseResource {
  /**
   * The names of the events a new webhook may subscribe to: every `WebhookEventType` except the
   * deprecated ones.
   */
  async list(options?: CallOptions): Promise<string[]> {
    const response = await this.send<{ Events: string[] }>(
      'GET',
      path`/webhook/events`,
      undefined,
      options,
    );
    return unwrapList(response, 'Events');
  }

  /**
   * A sample payload of `event`, with dummy values, to show which fields its deliveries carry. An
   * unknown or deprecated event fails with a 400.
   */
  async get(event: string, options?: CallOptions): Promise<WebhookEventSample> {
    const response = await this.send<WebhookEventSample>(
      'GET',
      path`/webhook/events/${event}`,
      undefined,
      options,
    );
    return { Event: unwrap(response, 'Event'), Sample: unwrap(response, 'Sample') };
  }
}

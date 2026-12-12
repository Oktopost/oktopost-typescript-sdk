import type { BaseHttpClient } from '../../http/base-client.js';
import { WebhookConfigsResource } from './webhooks.js';
import { WebhookLogResource } from './webhook-log.js';
import { WebhookEventsResource } from './webhook-events.js';

export class EventsNamespace {
  readonly webhooks: WebhookConfigsResource;
  readonly webhookLog: WebhookLogResource;
  readonly webhookEvents: WebhookEventsResource;

  constructor(httpClient: BaseHttpClient) {
    this.webhooks = new WebhookConfigsResource(httpClient);
    this.webhookLog = new WebhookLogResource(httpClient);
    this.webhookEvents = new WebhookEventsResource(httpClient);
  }
}

export { WebhookConfigsResource } from './webhooks.js';
export { WebhookLogResource } from './webhook-log.js';
export { WebhookEventsResource } from './webhook-events.js';

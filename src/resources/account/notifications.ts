import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { NotificationSettings, UpdateNotificationParams } from '../../types/account.js';

/** The email notifications of the API user, not those of other users. */
export class NotificationsResource extends BaseResource {
  async get(options?: CallOptions): Promise<NotificationSettings> {
    return this.field<{ Items: NotificationSettings }>(
      'GET',
      path`/notification`,
      'Items',
      undefined,
      options,
    );
  }

  async update(
    params: UpdateNotificationParams,
    options?: CallOptions,
  ): Promise<NotificationSettings> {
    return this.field<{ Items: NotificationSettings }>(
      'POST',
      path`/notification`,
      'Items',
      { body: params },
      options,
    );
  }
}

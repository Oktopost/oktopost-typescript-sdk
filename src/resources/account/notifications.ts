import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { NotificationSettings, UpdateNotificationParams } from '../../types/account.js';

export class NotificationsResource extends BaseResource {
  async get(): Promise<NotificationSettings> {
    return this.field<{ Items: NotificationSettings }>('GET', path`/notification`, 'Items');
  }

  async update(params: UpdateNotificationParams): Promise<NotificationSettings> {
    return this.field<{ Items: NotificationSettings }>('POST', path`/notification`, 'Items', {
      body: params,
    });
  }
}

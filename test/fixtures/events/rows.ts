// The rows the events lists answer with, as the Oktopost-App origin/master code builds them.
import { id } from '../../helpers/id.js';

/**
 * A row of GET /webhook: the columns QueryWebhooks selects, with the date of the latest payload
 * (QueryWebhooks.php:25-36) and IsEnabled cast to an int (:84-88).
 */
export function webhookRow(index: number) {
  return {
    Id: id('0WA', index),
    Name: `Hook ${index}`,
    Description: '',
    Event: 'postCreated',
    Url: `https://example.com/hook/${index}`,
    LastExecutionDate: '2026-12-01 11:00:00',
    IsEnabled: 1,
    Secret: 'YWM3ZjZmOGRhMDBiMjUyOGEwNzhmNWZiODc5MjIxOTIxZmIxMTc0NmIyYzc0Yj',
    Created: '2026-12-01 10:00:00',
    Modified: '2026-12-01 10:00:00',
  };
}

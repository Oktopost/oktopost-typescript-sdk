import { id } from '../../helpers/id.js';

/** A row of GET /webhook, whose IsEnabled is 0 or 1 and not a boolean. */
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

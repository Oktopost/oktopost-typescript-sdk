import { describe, it, expect, expectTypeOf } from 'vitest';
import { webhookRow } from '../../../fixtures/events/rows.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';
const ID = '0WA000000000001';

// JsonResponse::success() (library/Oktopost/Web/JsonResponse.php:200-203).
const SUCCESS = { Result: true };

// WebhookController::sendWebhook (WebhookController.php:38-46) answers Webhook::toArray()
// (Webhook.php:34-48) without IsRunning and IsHidden; IsEnabled is a bool there, and the name
// is stored through htmlentities() (:89).
const webhook = {
  Id: ID,
  Created: '2026-12-01 10:00:00',
  Modified: '2026-12-01 10:00:00',
  AccountId: '001000000000001',
  CreatedBy: '00A000000000001',
  Name: 'R&amp;D',
  Description: '',
  Event: 'postCreated',
  Url: 'https://example.com/hook',
  UrlHash: 'bd3e42731ab5f9a285c8aa64442b8f9a',
  Secret: 'YWM3ZjZmOGRhMDBiMjUyOGEwNzhmNWZiODc5MjIxOTIxZmIxMTc0NmIyYzc0Yj',
  IsEnabled: true,
  Deleted: '3999-12-31 23:59:59',
};

// WebhookController::indexByUrl (WebhookController.php:167-191) maps each webhook with
// WebhookMapper::map, which gives IsEnabled as 0 or 1 and LastExecutionDate as '-' (:25-26).
const listItem = {
  Id: ID,
  Name: 'R&amp;D',
  Description: '',
  Event: 'postCreated',
  Url: 'https://example.com/hook',
  LastExecutionDate: '-',
  IsEnabled: 1,
  Secret: 'YWM3ZjZmOGRhMDBiMjUyOGEwNzhmNWZiODc5MjIxOTIxZmIxMTc0NmIyYzc0Yj',
  Created: '2026-12-01 10:00:00',
  Modified: '2026-12-01 10:00:00',
};

function page(items: object[], total: number) {
  return { Result: true, Items: items, Total: total };
}

describe('events.webhooks at the fetch boundary', () => {
  it('get returns the webhook with IsEnabled as a boolean', async () => {
    // WebhookController.php:210-221.
    const api = createFakeApi([{ Result: true, Webhook: webhook }]);

    const result = await api.client.events.webhooks.get(ID);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/webhook/${ID}`, body: undefined },
    ]);
    expect(result).toStrictEqual(webhook);
    expectTypeOf(result.IsEnabled).toEqualTypeOf<boolean>();
    expectTypeOf(result.Secret).toEqualTypeOf<string>();
  });

  it.each([
    ['no filter', undefined, '/webhook'],
    [
      'an event, a name, an order and a page',
      {
        event: 'postCreated',
        name: 'CRM',
        _order: 'isEnabled,0|name,1' as const,
        _page: 1,
        _count: 20 as const,
      },
      '/webhook?event=postCreated&name=CRM&_order=isEnabled%2C0%7Cname%2C1&_page=1&_count=20',
    ],
  ])('list with %s sends its query and resolves to the page', async (_, params, path) => {
    // WebhookController.php:130-160 reads name and event and answers JsonResponse::query().
    const api = createFakeApi([page([webhookRow(1)], 21)]);

    const result = await api.client.events.webhooks.list(params);

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}${path}`, body: undefined }]);
    expect(result).toStrictEqual({ Items: [webhookRow(1)], Total: 21 });
  });

  it('list looks a webhook up by url and event, and returns list items', async () => {
    const api = createFakeApi([page([listItem], 1)]);

    const result = await api.client.events.webhooks.list({
      url: 'https://example.com/hook?a=1&b=2',
      event: 'postCreated',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/webhook?url=https%3A%2F%2Fexample.com%2Fhook%3Fa%3D1%26b%3D2&event=postCreated`,
      },
    ]);
    expect(result.Items).toStrictEqual([listItem]);
    expectTypeOf(result.Items[0]!.IsEnabled).toEqualTypeOf<0 | 1>();
    expectTypeOf(result.Items[0]!.LastExecutionDate).toEqualTypeOf<string>();
  });

  it('create posts every field it is given, isHidden included, and resolves to the webhook', async () => {
    // WebhookController.php:76-93,194-208; the answer leaves IsHidden out.
    const created = { ...webhook, Description: 'Posts to the CRM' };
    const api = createFakeApi([{ Result: true, Webhook: created }]);

    const result = await api.client.events.webhooks.create({
      event: 'postCreated',
      name: 'R&D',
      url: 'https://example.com/hook',
      description: 'Posts to the CRM',
      isEnabled: 1,
      isHidden: 1,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/webhook`,
        body:
          'event=postCreated&name=R%26D&url=https%3A%2F%2Fexample.com%2Fhook' +
          '&description=Posts+to+the+CRM&isEnabled=1&isHidden=1',
      },
    ]);
    expect(result).toStrictEqual(created);
  });

  it('update posts to /webhook/:id, which the API routes to putAction, and resolves to the webhook', async () => {
    // Zend/Rest/Route.php:209-212; WebhookController.php:95-128,223-237 changes only the fields
    // sent.
    const updated = { ...webhook, Name: 'CRM sync', IsEnabled: false };
    const api = createFakeApi([{ Result: true, Webhook: updated }]);

    const result = await api.client.events.webhooks.update(ID, { name: 'CRM sync', isEnabled: 0 });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/webhook/${ID}`, body: 'name=CRM+sync&isEnabled=0' },
    ]);
    expect(result).toStrictEqual(updated);
  });

  it('delete sends DELETE /webhook/:id and resolves to undefined', async () => {
    // WebhookController.php:239-256.
    const api = createFakeApi([SUCCESS]);

    const result = await api.client.events.webhooks.delete(ID);

    expect(api.requests).toMatchObject([
      { method: 'DELETE', url: `${API}/webhook/${ID}`, body: undefined },
    ]);
    expect(result).toBeUndefined();
  });
});

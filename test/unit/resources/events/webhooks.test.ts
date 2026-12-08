import { describe, it, expect, expectTypeOf } from 'vitest';
import { WebhookConfigsResource } from '../../../../src/resources/events/webhooks.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('WebhookConfigsResource', () => {
  it('get calls GET /webhook/{id}', async () => {
    const http = createMockHttpClient();
    const webhooks = new WebhookConfigsResource(http);
    const mockWebhook = { Id: 'wh1', Name: 'My Webhook' };
    (http.get as any).mockResolvedValue({ Result: true, Webhook: mockWebhook });

    const result = await webhooks.get('wh1');

    expect(http.get).toHaveBeenCalledWith('/webhook/wh1');
    expect(result).toEqual(mockWebhook);
  });

  it('list calls GET /webhook with params', async () => {
    const http = createMockHttpClient();
    const webhooks = new WebhookConfigsResource(http);
    const mockResponse = { Result: true, Items: [{ Id: 'wh1' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await webhooks.list({ event: 'postCreated' });

    expect(http.get).toHaveBeenCalledWith('/webhook', { event: 'postCreated' });
    expect(result).toEqual({ Items: [{ Id: 'wh1' }], Total: 1 });
  });

  it('listAll yields all items', async () => {
    const http = createMockHttpClient();
    const webhooks = new WebhookConfigsResource(http);
    (http.get as any).mockResolvedValueOnce({
      Result: true,
      Items: [{ Id: 'wh1' }, { Id: 'wh2' }],
      Total: 2,
    });

    const items = [];
    for await (const item of webhooks.listAll()) {
      items.push(item);
    }

    expect(items).toHaveLength(2);
  });

  it('create calls POST /webhook and returns Webhook', async () => {
    const http = createMockHttpClient();
    const webhooks = new WebhookConfigsResource(http);
    const mockWebhook = { Id: 'wh1', Name: 'New', Secret: 'abc' };
    (http.post as any).mockResolvedValue({ Result: true, Webhook: mockWebhook });

    const params = { event: 'postCreated', name: 'New', url: 'https://example.com/hook' };
    const result = await webhooks.create(params);

    expect(http.post).toHaveBeenCalledWith('/webhook', params);
    expect(result).toEqual(mockWebhook);
  });

  it('create passes isHidden parameter', async () => {
    const http = createMockHttpClient();
    const webhooks = new WebhookConfigsResource(http);
    const mockWebhook = { Id: 'wh1', Name: 'Hidden', IsHidden: 1 };
    (http.post as any).mockResolvedValue({ Result: true, Webhook: mockWebhook });

    const params = { event: 'postCreated', name: 'Hidden', url: 'https://example.com/hook', isHidden: 1 as const };
    const result = await webhooks.create(params);

    expect(http.post).toHaveBeenCalledWith('/webhook', params);
    expect(result).toEqual(mockWebhook);
  });

  it('update calls POST /webhook/{id} and returns Webhook', async () => {
    const http = createMockHttpClient();
    const webhooks = new WebhookConfigsResource(http);
    const mockWebhook = { Id: 'wh1', Name: 'Updated' };
    (http.post as any).mockResolvedValue({ Result: true, Webhook: mockWebhook });

    const result = await webhooks.update('wh1', { name: 'Updated' });

    expect(http.post).toHaveBeenCalledWith('/webhook/wh1', { name: 'Updated' });
    expect(result).toEqual(mockWebhook);
  });

  it('delete calls DELETE /webhook/{id}', async () => {
    const http = createMockHttpClient();
    const webhooks = new WebhookConfigsResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await webhooks.delete('wh1');

    expect(http.delete).toHaveBeenCalledWith('/webhook/wh1');
    expect(result).toBeUndefined();
  });
});

// WebhookController::sendWebhook (WebhookController.php:38-46) answers Webhook::toArray() without
// IsRunning and IsHidden; IsEnabled is a bool there.
const webhook = {
  Id: '0WH000000000001',
  Created: '2026-12-01 10:00:00',
  Modified: '2026-12-01 10:00:00',
  AccountId: '001000000000001',
  CreatedBy: '00u000000000001',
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
  Id: '0WH000000000001',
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

describe('events.webhooks at the fetch boundary', () => {
  it('get returns the webhook with IsEnabled as a boolean', async () => {
    const api = createFakeApi([{ Result: true, Webhook: webhook }]);

    const result = await api.client.events.webhooks.get('0WH000000000001');

    expect(api.requests[0]).toMatchObject({
      method: 'GET',
      url: 'https://api.oktopost.com/v2/webhook/0WH000000000001',
    });
    expect(result).toEqual(webhook);
    expectTypeOf(result.IsEnabled).toEqualTypeOf<boolean>();
    expectTypeOf(result.Secret).toEqualTypeOf<string>();
  });

  it('list looks a webhook up by url and event, and returns list items', async () => {
    const api = createFakeApi([{ Result: true, Items: [listItem], Total: 1 }]);

    const result = await api.client.events.webhooks.list({
      url: 'https://example.com/hook?a=1&b=2',
      event: 'postCreated',
    });

    expect(api.requests[0]).toMatchObject({
      method: 'GET',
      url: 'https://api.oktopost.com/v2/webhook?url=https%3A%2F%2Fexample.com%2Fhook%3Fa%3D1%26b%3D2&event=postCreated',
    });
    expect(result.Items).toEqual([listItem]);
    expectTypeOf(result.Items[0]!.IsEnabled).toEqualTypeOf<0 | 1>();
    expectTypeOf(result.Items[0]!.LastExecutionDate).toEqualTypeOf<string>();
  });
});

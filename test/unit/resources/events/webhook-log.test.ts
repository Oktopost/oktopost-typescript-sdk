import { describe, it, expect, expectTypeOf } from 'vitest';
import { WebhookLogResource } from '../../../../src/resources/events/webhook-log.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('WebhookLogResource', () => {
  it('list calls GET /webhook-log/{webhookId}', async () => {
    const http = createMockHttpClient();
    const log = new WebhookLogResource(http);
    const mockResponse = { Result: true, Items: [{ Id: 'wl1' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await log.list('wh1');

    expect(http.get).toHaveBeenCalledWith('/webhook-log/wh1');
    expect(result).toEqual(mockResponse);
  });
});

// QueryWebhookPayloadLogs.php:33-42 selects Payload as the stored JSON text, and :12-18 turns an
// empty Error into null.
const entry = {
  Id: '0WR000000000001',
  WebhookPayloadId: '0WP000000000001',
  WebhookRequestId: '0WQ000000000001',
  Created: '2026-12-01 10:00:00',
  ResponseCode: 200,
  ExecutionTime: 120,
  Error: null,
  Payload: '{"Id":"0PO00000000001A","Message":"Caf\\u00e9"}',
};

describe('events.webhookLog at the fetch boundary', () => {
  it('returns each Payload as the JSON text Oktopost sent', async () => {
    const api = createFakeApi([{ Result: true, Items: [entry], Total: 1 }]);

    const result = await api.client.events.webhookLog.list('0WH000000000001');

    expect(api.requests[0]).toMatchObject({
      method: 'GET',
      url: 'https://api.oktopost.com/v2/webhook-log/0WH000000000001',
    });
    const [item] = result.Items;
    expectTypeOf(item!.Payload).toEqualTypeOf<string>();
    expect(JSON.parse(item!.Payload)).toEqual({ Id: '0PO00000000001A', Message: 'Café' });
    expect(item!.Error).toBeNull();
  });
});

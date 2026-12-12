import { OktopostApiError } from '../../../../src/http/errors.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

describe('events.webhookEvents at the fetch boundary', () => {
  it('list returns the event names the API serves', async () => {
    // WebhookEventController.php:43-48 answers WebhookEvents::getSupported() (WebhookEvents.php:86-93).
    const events = ['newAdvocacyMessage', 'postSent', 'newInboxItem', 'approvalItemApproved'];
    const api = createFakeApi([{ Result: true, Events: events }]);

    const result = await api.client.events.webhookEvents.list();

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}/webhook/events` }]);
    expect(result).toEqual(events);
  });

  it('list throws when Events is not a list', async () => {
    const api = createFakeApi([{ Result: true, Events: { 1: 'postSent' } }]);

    await expect(api.client.events.webhookEvents.list()).rejects.toMatchObject({
      name: 'OktopostError',
      message: "The response from GET /webhook/events (status 200) has no list in 'Events'",
    });
  });

  it('get returns the event and its sample payload', async () => {
    // WebhookEventController.php:50-66; the click sample is one payload object, trimmed here
    // (WebhookEventSampleCatalog.php:324-353).
    const sample = {
      Id: 'lnk00000000000000',
      Created: '2026-01-01 12:00:00',
      AccountId: '001000000000000',
      Network: 'linkedin',
      UserAgent: 'Mozilla/5.0',
      Link: { Id: 'lnk00000000000000', Hash: 'abc123', LongUrl: 'https://example.com/article' },
    };
    const api = createFakeApi([{ Result: true, Event: 'newClick', Sample: sample }]);

    const result = await api.client.events.webhookEvents.get('newClick');

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}/webhook/events/newClick` }]);
    expect(result).toEqual({ Event: 'newClick', Sample: sample });
  });

  it('get returns a list sample for an inbox item event', async () => {
    // newInboxItem samples one payload per inbox item type, trimmed here
    // (WebhookEventSampleCatalog.php:63, 557-567, 587-600).
    const item = (ItemType: string) => ({
      Id: 'itm00000000000000',
      Created: '2026-01-01 12:00:00',
      Network: 'linkedin',
      ItemType,
      Status: 'open',
      Origin: 'owned',
    });
    const sample = [item('comment'), item('conversation')];
    const api = createFakeApi([{ Result: true, Event: 'newInboxItem', Sample: sample }]);

    const result = await api.client.events.webhookEvents.get('newInboxItem');

    expect(result.Sample).toEqual(sample);
  });

  it('get throws the 400 the API answers for a deprecated event', async () => {
    // WebhookEventController.php:56-60.
    const api = createFakeApi([
      Response.json(
        {
          Result: false,
          Errors: { Webhook: { Event: 'Unknown or deprecated webhook event' } },
        },
        { status: 400 },
      ),
    ]);

    const error = await api.client.events.webhookEvents
      .get('newConversation')
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      message: 'Unknown or deprecated webhook event',
    });
  });
});

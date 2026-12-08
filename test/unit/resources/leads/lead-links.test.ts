import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

describe('leads.links at the fetch boundary', () => {
  it('replace posts the integration and both record ids and resolves to undefined', async () => {
    // LeadLinkReplaceController.php:32-65 reads the three ids and answers success()
    // (JsonResponse.php:200-203).
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.leads.links.replace({
      integrationId: '014000000000001',
      linkedRecordId: '00Q000000000001AAA',
      newLinkedRecordId: '00Q000000000002AAA',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/lead-link-replace`,
        body:
          'integrationId=014000000000001&linkedRecordId=00Q000000000001AAA' +
          '&newLinkedRecordId=00Q000000000002AAA',
      },
    ]);
    expect(result).toBeUndefined();
  });
});

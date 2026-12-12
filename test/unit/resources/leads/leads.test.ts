import { describe, it, expect } from 'vitest';
import { lead } from '../../../fixtures/leads/rows.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';
const ID = '0ld000000000001';

// JsonResponse::success() (library/Oktopost/Web/JsonResponse.php:200-203).
const SUCCESS = { Result: true };

describe('leads.leads at the fetch boundary', () => {
  it('get sends GET /lead/:id and resolves to the Lead with its linked records', async () => {
    // LeadController.php:194-204; RemoteLeads lists the records the lead is linked to (:100-121),
    // and a synced lead reads linked (LeadStatusMapper.php:30-32,48-54).
    const linked = {
      ...lead(1),
      Status: 'linked',
      RemoteLeads: [
        {
          IntegrationID: '014000000000001',
          RemoteIdentifier: 'ada@example.com',
          LinkedLeadId: '00Q000000000001AAA',
          IntegrationType: 'salesforce',
        },
      ],
    };
    const api = createFakeApi([{ Result: true, Lead: linked }]);

    const result = await api.client.leads.leads.get(ID);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/lead/${ID}`, body: undefined },
    ]);
    expect(result).toStrictEqual(linked);
  });

  it.each([
    ['no filter', undefined, '/lead'],
    ['a search', { search: 'john' }, '/lead?search=john'],
    // VariableValidation::getBoolean reads the text true as true and false as false
    // (VariableValidation.php:107-123).
    ['all_leads: true', { all_leads: true }, '/lead?all_leads=true'],
    ['all_leads: false', { all_leads: false }, '/lead?all_leads=false'],
  ])('list with %s sends its query and resolves to the page', async (_, params, path) => {
    // LeadController.php:134-192.
    const api = createFakeApi([{ Result: true, Items: [lead(1)], Total: 1 }]);

    const result = await api.client.leads.leads.list(params);

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}${path}`, body: undefined }]);
    expect(result).toStrictEqual({ Items: [lead(1)], Total: 1 });
  });

  it('delete sends DELETE /lead/:id and resolves to undefined', async () => {
    // LeadController.php:206-211.
    const api = createFakeApi([SUCCESS]);

    const result = await api.client.leads.leads.delete(ID);

    expect(api.requests).toMatchObject([
      { method: 'DELETE', url: `${API}/lead/${ID}`, body: undefined },
    ]);
    expect(result).toBeUndefined();
  });
});

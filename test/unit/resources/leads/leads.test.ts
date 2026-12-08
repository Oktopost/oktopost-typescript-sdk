import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';
const ID = '0ld000000000001';

// JsonResponse::success() (library/Oktopost/Web/JsonResponse.php:200-203).
const SUCCESS = { Result: true };

// LeadController::mapLead (LeadController.php:77-126): OutboundLead (OutboundLead.php:35-50)
// with the lead's Profiles, and Status made public by LeadStatusMapper::toPublicStatus.
function lead(index: number) {
  return {
    Id: `0ld${String(index).padStart(12, '0')}`,
    ParentId: null,
    AccountId: '001000000000001',
    Type: 'person',
    Email: `lead${index}@example.com`,
    Name: `Ada Lovelace ${index}`,
    FirstName: 'Ada',
    LastName: `Lovelace ${index}`,
    Photo: null,
    Phone: null,
    IsTracked: true,
    IsOptOut: false,
    Company: 'Analytical Engines',
    Status: 'new',
    Location: null,
    Website: null,
    Profiles: [{ Network: 'LinkedIn', Url: 'https://www.linkedin.com/in/ada' }],
  };
}

// LeadController.php:188-191 answers Items and Total.
function page(items: object[], total: number) {
  return { Result: true, Items: items, Total: total };
}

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
    const api = createFakeApi([page([lead(1)], 1)]);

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

describe('leads.leads.listAll', () => {
  const leads = Array.from({ length: 102 }, (_, index) => lead(index));

  it.each([
    {
      stop: 'once it has Total items',
      replies: [page(leads.slice(0, 100), 101), page(leads.slice(100, 101), 101)],
      yielded: leads.slice(0, 101),
      pages: 2,
    },
    {
      // LeadController.php:176-185 leaves out a lead it cannot load, so Total can count more.
      stop: 'at an empty page, when Total counts leads the API left out',
      replies: [page(leads.slice(0, 100), 102), page([], 102)],
      yielded: leads.slice(0, 100),
      pages: 2,
    },
    {
      stop: 'after one page when that page holds Total',
      replies: [page(leads.slice(0, 100), 100)],
      yielded: leads.slice(0, 100),
      pages: 1,
    },
  ])(
    'reads pages of 100 with the caller filters and stops $stop',
    async ({ replies, yielded, pages }) => {
      // LeadController.php:137-138 takes _page and a _count up to 100.
      const api = createFakeApi(replies);

      const items = await Array.fromAsync(
        api.client.leads.leads.listAll({ search: 'ada', all_leads: true }),
      );

      expect(items).toStrictEqual(yielded);
      expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual(
        Array.from(
          { length: pages },
          (_, index) => `GET ${API}/lead?search=ada&all_leads=true&_page=${index}&_count=100`,
        ),
      );
    },
  );
});

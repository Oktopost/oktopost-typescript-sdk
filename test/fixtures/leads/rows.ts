import { id } from '../../helpers/id.js';

/** A row of GET /lead. */
export function lead(index: number) {
  return {
    Id: id('0ld', index),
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

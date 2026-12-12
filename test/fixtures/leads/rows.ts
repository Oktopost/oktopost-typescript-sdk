// The rows the leads lists answer with, as the Oktopost-App origin/master code builds them.
import { id } from '../../helpers/id.js';

/**
 * LeadController::mapLead (LeadController.php:77-126): OutboundLead (OutboundLead.php:35-50) with
 * the lead's Profiles, and Status made public by LeadStatusMapper::toPublicStatus. Lead ids carry
 * the People service's 0ld (PDBIds.php:31).
 */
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

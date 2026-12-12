// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// Each fixture is what the API sends, shaped from the PHP cited next to it, assigned to the SDK
// type: a field the type lacks, a required field the API leaves out, or a value outside a union
// fails the typecheck.
import { expectTypeOf } from 'vitest';
import type { Lead, LeadActivity, LeadRemoteLink } from '../../src/types/leads.js';

// Leads
// A lead without a name or a linked record (OutboundLead.php:35-50, LeadController.php:77-126)
{
  const anonymous: Lead = {
    Id: '0ld000000000001',
    ParentId: null,
    AccountId: '001000000000001',
    Type: 'person',
    Email: '',
    Name: null,
    FirstName: null,
    LastName: null,
    Photo: null,
    Phone: null,
    IsTracked: true,
    IsOptOut: false,
    Company: null,
    Location: null,
    Website: null,
    Status: 'new',
    // ProfileProperty.php:206 may leave the URL out.
    Profiles: [{ Network: 'LinkedIn', Url: null }],
  };
  // RemoteDataLoader.php:108-145 may find no identifier; LeadController.php:104-115 sends no link
  // without an integration.
  const linked: Lead = {
    ...anonymous,
    Status: 'linked',
    RemoteLeads: [
      {
        IntegrationID: '014000000000001',
        RemoteIdentifier: null,
        LinkedLeadId: '00Q000000000001',
        IntegrationType: 'salesforce',
      },
    ],
  };

  expectTypeOf<LeadRemoteLink['IntegrationID']>().toEqualTypeOf<string>();
  void [anonymous, linked];
}

// Lead activities
// Names the lead ContactId, and the profile may be null (LeadActivityMapper.php:22-32, OutboundLeadActivity.php:28-36)
{
  const activity: LeadActivity = {
    Id: 'act000000000001',
    ActivityDate: '2026-12-01 09:00:00',
    AccountId: '001000000000001',
    ContactId: '0ld000000000001',
    Type: 'click',
    Network: 'LinkedIn',
    ProfileId: null,
    PostlogId: null,
    Data: {},
  };

  expectTypeOf<LeadActivity>().not.toHaveProperty('LeadId');
  void activity;
}

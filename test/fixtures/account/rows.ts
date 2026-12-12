// The rows the account lists answer with, as the Oktopost-App origin/master code builds them.
import { id } from '../../helpers/id.js';

/**
 * A row of GET /user: the columns QueryUsers selects (QueryUsers.php:21-30); Role is a built-in
 * role's id or a custom role's name.
 */
export function userRow(index: number) {
  return {
    Id: id('00A', index),
    Name: `User ${index}`,
    Email: `user${index}@example.com`,
    LastLogin: '2026-12-01 09:00:00',
    Timezone: 'UTC',
    Language: 'en',
    Role: 'publisher',
  };
}

/**
 * CredentialTargetingPresetController::toArray (CredentialTargetingPresetController.php:16-35) of a
 * LinkedIn preset, which nulls what it does not target (AudienceTargetingPresetService.php:258-354).
 */
export function targetingPreset(index: number) {
  return {
    Id: id('0tp', index),
    CredentialId: '003000000000001',
    AccountId: '001000000000001',
    Name: `EMEA engineers ${index}`,
    Gender: null,
    MinAge: 0,
    MaxAge: 0,
    Interests: null,
    Education: 0,
    CompanySize: null,
    Industry: ['4'],
    Function: ['8'],
    Seniority: null,
    Geography: [{ value: 'urn:li:geo:100506914', name: 'Europe' }],
    Language: null,
  };
}

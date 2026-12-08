// The rows the analytics lists answer with, as the Oktopost-App origin/master code builds them.

export const id = (prefix: string, index: number) => `${prefix}${String(index).padStart(12, '0')}`;

/**
 * A row of GET /click: the columns QueryClicks selects (QueryClicks.php:61-91), with Picture cast to
 * an int (:140) and LeadId blanked for a click the People service has no lead for (:201-219).
 * ConvertedDate is the zero date until the click converts (:133).
 */
export function click(index: number) {
  return {
    Id: id('009', index),
    Created: '2026-12-01 09:30:00',
    CampaignId: '002000000000001',
    MessageId: '005000000000001',
    PostId: '004000000000001',
    PostlogId: '007000000000001',
    LeadId: '',
    ConversionTagId: null,
    CredentialId: '003000000000001',
    CampaignName: 'Product launch',
    CredentialName: 'Oktopost',
    Message: 'Read how the launch went',
    LinkUrl: 'https://www.oktopost.com/blog/launch',
    LinkTitle: 'The launch',
    ImageUrl: '',
    Picture: 0,
    RemoteUrl: 'https://www.linkedin.com/feed/update/urn:li:share:7000000000000000001',
    ConvertedDate: '0000-00-00 00:00:00',
    Network: 'LinkedIn',
    UserAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    GeoCountry: 'Israel',
    GeoCity: 'Tel Aviv',
    GeoOrganization: '',
    GeoLongitude: 34.7818,
    GeoLatitude: 32.0853,
  };
}

/**
 * A row of GET /dashboard: the columns DashboardQuery selects (DashboardQuery.php:217-229), with
 * IsFavorite as a bool and IsShared and HasSharedPassword dropped for an account without link
 * sharing (:40-76).
 */
export function dashboardListItem(index: number) {
  return {
    Id: id('0DB', index),
    Name: `Weekly ${index}`,
    Description: 'Weekly numbers',
    Visibility: 'shared',
    CreatedBy: '00A000000000001',
    Created: '2026-11-01 09:00:00',
    UserId: '00A000000000001',
    IsFavorite: false,
    CreatorName: 'Ann Lee',
  };
}

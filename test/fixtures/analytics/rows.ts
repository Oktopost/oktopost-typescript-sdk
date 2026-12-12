import { id } from '../../helpers/id.js';

/** A row of GET /click. ConvertedDate is the zero date until the click converts. */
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

/** A row of GET /dashboard. */
export function dashboardListItem(index: number) {
  return {
    Id: id('dsh', index),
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

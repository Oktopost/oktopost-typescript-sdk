import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { campaign, campaignRow, createdCampaign } from '../../../fixtures/publishing/campaigns.js';

const API = 'https://api.oktopost.com/v2';

describe('publishing.campaigns', () => {
  it('get reads the campaign at its path', async () => {
    const api = createFakeApi([{ Result: true, Campaign: campaign }]);

    const result = await api.client.publishing.campaigns.get(campaign.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/campaign/002000000000001`, body: undefined },
    ]);
    expect(result).toEqual(campaign);
  });

  it('get sends withTags, and keeps the tag names and the teams of a campaign in a team', async () => {
    const tagged = {
      ...campaign,
      Teams: [{ Id: '025000000000001', Name: 'EMEA' }],
      Tags: ['Launch', 'Q4'],
    };
    const api = createFakeApi([{ Result: true, Campaign: tagged }]);

    const result = await api.client.publishing.campaigns.get(campaign.Id, { withTags: 1 });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/campaign/002000000000001?withTags=1`, body: undefined },
    ]);
    expect(result).toEqual(tagged);
  });

  it('list sends its search, filters, paging and order', async () => {
    const row = { ...campaignRow, Tags: ['Launch'] };
    const api = createFakeApi([{ Result: true, Items: [row], Total: 61 }]);

    const page = await api.client.publishing.campaigns.list({
      q: 'launch',
      status: 'active',
      withTags: 1,
      _page: 1,
      _count: 50,
      _order: 'name,1',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/campaign?q=launch&status=active&withTags=1&_page=1&_count=50&_order=name%2C1`,
        body: undefined,
      },
    ]);
    expect(page).toEqual({ Items: [row], Total: 61 });
  });

  it('list sends several statuses as the comma list the docs show', async () => {
    const archived = { ...campaignRow, Status: 'archived' as const };
    const paused = {
      ...campaignRow,
      Id: '002000000000002',
      Name: 'Webinar',
      Status: 'paused' as const,
    };
    const api = createFakeApi([{ Result: true, Items: [archived, paused], Total: 2 }]);

    const page = await api.client.publishing.campaigns.list({ status: 'archived,paused' });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/campaign?status=archived%2Cpaused`, body: undefined },
    ]);
    expect(page).toEqual({ Items: [archived, paused], Total: 2 });
  });

  it('create posts the name, URL and tag ids, and returns the campaign as the API built it', async () => {
    const api = createFakeApi([{ Result: true, Campaign: createdCampaign }]);

    const result = await api.client.publishing.campaigns.create({
      name: 'Webinar',
      url: 'https://www.oktopost.com/webinar',
      tagIds: '0AF000000000001,0AF000000000002',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/campaign`,
        body: 'name=Webinar&url=https%3A%2F%2Fwww.oktopost.com%2Fwebinar&tagIds=0AF000000000001%2C0AF000000000002',
      },
    ]);
    expect(result).toEqual(createdCampaign);
  });

  it('update posts what changes to the campaign, and returns the campaign', async () => {
    const paused = { ...campaign, Status: 'paused' as const, Name: 'Product launch 2026' };
    const api = createFakeApi([{ Result: true, Campaign: paused }]);

    const result = await api.client.publishing.campaigns.update(campaign.Id, {
      name: 'Product launch 2026',
      status: 'paused',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/campaign/002000000000001`,
        body: 'name=Product+launch+2026&status=paused',
      },
    ]);
    expect(result).toEqual(paused);
  });
});

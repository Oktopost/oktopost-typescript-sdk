import { Oktopost } from 'oktopost';

const client = new Oktopost({
  accountId: process.env.OKTOPOST_ACCOUNT_ID!,
  apiKey: process.env.OKTOPOST_API_KEY!,
});

async function main() {
  const allCampaigns = await Array.fromAsync(
    client.publishing.campaigns.listAll({ status: 'active' }),
  );
  console.log(`Generating report for ${allCampaigns.length} active campaigns\n`);

  for (const campaign of allCampaigns) {
    const posts = await Array.fromAsync(
      client.publishing.posts.listAll({ campaignId: campaign.Id }),
    );

    let totalClicks = 0;
    let totalShares = 0;

    for (const { Id } of posts) {
      const { Stats } = await client.publishing.posts.get(Id, { stats: 1 });
      totalClicks += Number(Stats?.LinkClicks ?? 0);
      totalShares += Number(Stats?.Shares ?? 0);
    }

    console.log(`Campaign: ${campaign.Name}`);
    console.log(`  Posts: ${posts.length}`);
    console.log(`  Clicks: ${totalClicks}`);
    console.log(`  Shares: ${totalShares}`);
    console.log();
  }
}

main().catch(console.error);

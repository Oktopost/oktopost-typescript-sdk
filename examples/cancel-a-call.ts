import { Oktopost, OktopostAbortError } from 'oktopost';

const client = new Oktopost({
  accountId: process.env.OKTOPOST_ACCOUNT_ID!,
  apiKey: process.env.OKTOPOST_API_KEY!,
});

async function recentPosts(signal?: AbortSignal, timeout?: number) {
  return client.publishing.posts.list({ _count: 50 }, { signal, timeout });
}

async function rawCampaigns(query?: object, signal?: AbortSignal) {
  return client.getHttpClient().request('GET', '/campaign', { query, signal });
}

async function main() {
  const controller = new AbortController();
  setTimeout(() => controller.abort(new Error('took too long')), 5_000);
  try {
    const posts = await recentPosts(controller.signal);
    console.log(`Fetched ${posts.Items.length} posts`);
    console.log(await rawCampaigns(undefined, controller.signal));
  } catch (err) {
    if (err instanceof OktopostAbortError) {
      console.log('Cancelled:', err.cause);
      return;
    }
    throw err;
  }
}

main().catch(console.error);

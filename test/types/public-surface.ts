// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// The package root: classes a consumer reaches through the client are type exports, so a consumer
// can name them but not build one outside the client.
import { expectTypeOf } from 'vitest';
import * as oktopost from '../../src/index.js';
import {
  Oktopost,
  OktopostArgumentError,
  OktopostConnectionError,
  OktopostError,
  type BaseHttpClient,
  type CampaignOrder,
  type CampaignsResource,
  type ExportItem,
  type MessageGetParams,
  type Page,
  type PublishingNamespace,
  type SortOrder,
} from '../../src/index.js';

{
  const client = new Oktopost({ accountId: '001000000000001', apiKey: 'key' });
  const http: BaseHttpClient = client.getHttpClient();
  const publishing: PublishingNamespace = client.publishing;
  const campaigns: CampaignsResource = client.publishing.campaigns;
  const order: CampaignOrder & SortOrder<'created' | 'name'> = 'created,0|name,1';
  const withTags: MessageGetParams = { withTags: 1 };
  expectTypeOf(client.analytics.exports.list).returns.resolves.toEqualTypeOf<Page<ExportItem>>();

  void [http, publishing, campaigns, order, withTags];
}

{
  // @ts-expect-error - BaseHttpClient is a type export: the client builds the one it uses
  const http = new oktopost.BaseHttpClient(undefined as never);
  // @ts-expect-error - resource classes are type exports
  const campaigns = oktopost.CampaignsResource;
  // @ts-expect-error - namespace classes are type exports
  const publishing = oktopost.PublishingNamespace;
  // @ts-expect-error - removed in 3.0.0: Array.fromAsync collects a listAll()
  const collectAll = oktopost.collectAll;
  // @ts-expect-error - BaseResource is not exported
  const base = oktopost.BaseResource;

  void [http, campaigns, publishing, collectAll, base];
}

{
  const client = new Oktopost({ accountId: '001000000000001', apiKey: 'key' });
  // @ts-expect-error - removed in 3.0.0: client.media.media and client.media.uploads
  const media = client.publishing.media;
  // @ts-expect-error - the http client is private: getHttpClient() returns it
  const http = client.httpClient;

  void [media, http];
}

{
  const describeFailure = (err: OktopostError) => {
    if (err instanceof OktopostArgumentError) {
      expectTypeOf(err).toExtend<OktopostError>();
    } else if (err instanceof OktopostConnectionError) {
      expectTypeOf(err.requestNotSent).toEqualTypeOf<boolean>();
      // @ts-expect-error - the client sets it
      err.requestNotSent = true;
    } else {
      expectTypeOf(err).toEqualTypeOf<OktopostError>();
    }
  };

  void describeFailure;
}

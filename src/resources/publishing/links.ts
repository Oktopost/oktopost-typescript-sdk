import { BaseResource } from '../base-resource.js';
import { toMap } from '../empty-values.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
import type {
  Link,
  LinkListItem,
  LinkListParams,
  LinkRecord,
  UpdateLinkParams,
} from '../../types/publishing.js';

/** The API sends `[]` for a link without UTM parameters. */
type SentLink = Omit<Link, 'Params'> & { Params: Link['Params'] | [] };

export class LinksResource extends BaseResource {
  /** `hash` is the 6 characters that end the short URL. */
  async getByHash(hash: string, options?: CallOptions): Promise<Link> {
    const { Params, ...link } = await this.field<{ Link: SentLink }>(
      'GET',
      path`/link/${hash}`,
      'Link',
      undefined,
      options,
    );
    return { ...link, Params: toMap(Params) };
  }

  async list(params?: LinkListParams, options?: CallOptions): Promise<Page<LinkListItem>> {
    return this.page<Page<LinkListItem>>('GET', path`/link`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<LinkListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<LinkListItem, void, undefined> {
    yield* this.autoPaginate<LinkListItem>(path`/link`, params, options);
  }

  async update(id: string, params: UpdateLinkParams, options?: CallOptions): Promise<LinkRecord> {
    return this.field<{ Link: LinkRecord }>(
      'POST',
      path`/link/${id}`,
      'Link',
      { body: params },
      options,
    );
  }
}

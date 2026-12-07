import type {
  ApiResponse,
  BaseHttpClient,
  HttpMethod,
  RequestOptions,
} from '../http/base-client.js';
import { unwrap, unwrapList } from '../http/unwrap.js';
import type { PaginatedApiResponse } from '../types/common.js';

export abstract class BaseResource {
  constructor(protected readonly httpClient: BaseHttpClient) {}

  /**
   * @internal
   * Sends one request and resolves to the parsed body with the request it answers: for a method
   * that reads more than one key, or a key the API may leave out.
   */
  protected send<B extends object>(
    method: HttpMethod,
    path: string,
    options?: RequestOptions,
  ): Promise<ApiResponse<B>> {
    return this.httpClient.send<B>(method, path, options);
  }

  /** @internal */
  protected async body<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T> {
    return (await this.send<T & object>(method, path, options)).body;
  }

  /**
   * @internal
   * Resolves to `body[key]`; throws an `OktopostError` naming the request when the body has no
   * `key` (see `unwrap`). `B` holds only the key the method reads, as in `{ Campaign: Campaign }`.
   */
  protected async field<B extends object>(
    method: HttpMethod,
    path: string,
    key: keyof B & string,
    options?: RequestOptions,
  ): Promise<B[keyof B]> {
    return unwrap(await this.send<B>(method, path, options), key);
  }

  /**
   * Yields the `Items` of every page, page by page, until a page comes back empty or the pages
   * read cover `Total`.
   */
  protected async *autoPaginate<T>(
    path: string,
    params?: object,
    pageSize: number = 100,
  ): AsyncGenerator<T, void, undefined> {
    for (let page = 0; ; page++) {
      const response = await this.send<PaginatedApiResponse<T>>('GET', path, {
        query: { ...params, _page: page, _count: pageSize },
      });
      const items = unwrapList(response, 'Items');
      if (items.length === 0) {
        return;
      }
      yield* items;
      if ((page + 1) * pageSize >= (response.body.Total ?? 0)) {
        return;
      }
    }
  }
}

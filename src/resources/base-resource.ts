import type {
  ApiResponse,
  BaseHttpClient,
  CallOptions,
  HttpMethod,
  RequestContent,
} from '../http/base-client.js';
import { unwrap, unwrapList } from '../http/unwrap.js';
import type { PaginatedApiResponse } from '../types/common.js';

export abstract class BaseResource {
  readonly #httpClient: BaseHttpClient;

  constructor(httpClient: BaseHttpClient) {
    this.#httpClient = httpClient;
  }

  /**
   * @internal
   * Sends one request and resolves to the parsed body with the request it answers: for a method
   * that reads more than one key, or a key the API may leave out.
   */
  protected send<B extends object>(
    method: HttpMethod,
    path: string,
    content?: RequestContent,
    options?: CallOptions,
  ): Promise<ApiResponse<B>> {
    return this.#httpClient.send<B>(method, path, content, options);
  }

  /** @internal */
  protected async body<T>(
    method: HttpMethod,
    path: string,
    content?: RequestContent,
    options?: CallOptions,
  ): Promise<T> {
    return (await this.send<T & object>(method, path, content, options)).body;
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
    content?: RequestContent,
    options?: CallOptions,
  ): Promise<B[keyof B]> {
    return unwrap(await this.send<B>(method, path, content, options), key);
  }

  /**
   * @internal
   * Yields the `Items` of every page, page by page, until a page comes back empty or the items
   * received reach the latest `Total`. Every page is sent with `options`, so once its signal aborts
   * the next page throws `OktopostAbortError`.
   */
  protected async *autoPaginate<T>(
    path: string,
    params?: object,
    options?: CallOptions,
    pageSize: number = 100,
  ): AsyncGenerator<T, void, undefined> {
    yield* this.offsetPages(async (page) => {
      const response = await this.send<PaginatedApiResponse<T>>(
        'GET',
        path,
        { query: { ...params, _page: page, _count: pageSize } },
        options,
      );
      return { Items: unwrapList(response, 'Items'), Total: response.body.Total };
    });
  }

  /**
   * @internal
   * Reads pages 0, 1, 2… until one comes back empty or the items received reach the latest `Total`
   * (a page without `Total` ends the scan). It counts what arrived rather than pages times the size
   * asked for, so it neither stops early where the API serves fewer items than asked for, nor
   * repeats the items of an endpoint that ignores paging and sends everything at once.
   */
  protected async *offsetPages<T>(
    readPage: (page: number) => Promise<{ Items: T[]; Total?: number }>,
  ): AsyncGenerator<T, void, undefined> {
    let received = 0;
    for (let page = 0; ; page++) {
      const { Items, Total } = await readPage(page);
      if (Items.length === 0) {
        return;
      }
      yield* Items;
      received += Items.length;
      if (received >= (Total ?? 0)) {
        return;
      }
    }
  }
}

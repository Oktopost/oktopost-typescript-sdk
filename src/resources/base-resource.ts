import type {
  ApiResponse,
  BaseHttpClient,
  CallOptions,
  HttpMethod,
  RequestContent,
} from '../http/base-client.js';
import { toPage, unwrap, withoutResult } from '../http/unwrap.js';
import type { Page } from '../types/common.js';
import { extendParams } from './extend-params.js';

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
  protected async fields<B extends object>(
    method: HttpMethod,
    path: string,
    required: readonly (keyof B & string)[],
    content?: RequestContent,
    options?: CallOptions,
  ): Promise<B> {
    const response = await this.send<B>(method, path, content, options);
    for (const key of required) unwrap(response, key);
    return withoutResult(response.body) as B;
  }

  /** @internal */
  protected async page<P extends Page<unknown>>(
    method: HttpMethod,
    path: string,
    content?: RequestContent,
    options?: CallOptions,
  ): Promise<P> {
    return toPage(await this.send<P>(method, path, content, options)) as P;
  }

  /**
   * @internal
   * Resolves to `body[key]`; throws an `OktopostError` naming the request when the body has no
   * `key` or `null` under it (see `unwrap`). `B` holds only the key the method reads, as in
   * `{ Campaign: Campaign }`.
   */
  protected async field<B extends object>(
    method: HttpMethod,
    path: string,
    key: keyof B & string,
    content?: RequestContent,
    options?: CallOptions,
  ): Promise<NonNullable<B[keyof B]>> {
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
      const response = await this.send<Page<T>>(
        'GET',
        path,
        { query: extendParams(params, { _page: page, _count: pageSize }) },
        options,
      );
      return toPage(response);
    });
  }

  /**
   * @internal
   * Reads pages 0, 1, 2… until one comes back empty or the items received reach the latest `Total`
   * using the count sent by the API. It counts what arrived rather than pages times the size
   * asked for, so it neither stops early where the API serves fewer items than asked for, nor
   * repeats the items of an endpoint that ignores paging and sends everything at once.
   */
  protected async *offsetPages<T>(
    readPage: (page: number) => Promise<{ Items: T[]; Total: number }>,
  ): AsyncGenerator<T, void, undefined> {
    let received = 0;
    for (let page = 0; ; page++) {
      const { Items, Total } = await readPage(page);
      if (Items.length === 0) {
        return;
      }
      yield* Items;
      received += Items.length;
      if (received >= Total) {
        return;
      }
    }
  }
}

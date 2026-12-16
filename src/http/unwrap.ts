import { OktopostError } from './errors.js';
import type { ApiResponse } from './base-client.js';
import type { Page } from '../types/common.js';

/**
 * Returns `body[key]`, and throws an `OktopostError` naming the request and the key when the
 * response has no such key or `null` under it. Use it only for a key the endpoint sends in every
 * successful response: the API leaves some keys out on success (for example `Data` after the last
 * approval of a workflow item), and those must be read directly.
 */
export function unwrap<B extends object, K extends keyof B & string>(
  response: ApiResponse<B>,
  key: K,
): NonNullable<B[K]> {
  const value = unwrapNullable(response, key);
  if (value == null) {
    throw responseError(response, `has no '${key}'`);
  }
  return value;
}

export function unwrapNullable<B extends object, K extends keyof B & string>(
  response: ApiResponse<B>,
  key: K,
): B[K] {
  if (!Object.hasOwn(response.body, key)) {
    throw responseError(response, `has no '${key}'`);
  }
  return response.body[key];
}

export function unwrapList<B extends object, K extends keyof B & string>(
  response: ApiResponse<B>,
  key: K,
): B[K] {
  const value = unwrapNullable(response, key);
  if (!Array.isArray(value)) {
    throw responseError(response, `has no list in '${key}'`);
  }
  return value;
}

/**
 * The body of a successful response without its `Result`, which is `true` there: the transport
 * throws for `Result: false`. An `Errors` in a successful response is the method's own data, such
 * as the entries a bulk invite refused, and stays.
 */
export function withoutResult<B extends object>(body: B): Omit<B, 'Result'> {
  const rest: { Result?: unknown } = { ...body };
  delete rest.Result;
  return rest as Omit<B, 'Result'>;
}

export function toPage<B extends Page<unknown>>(response: ApiResponse<B>): Omit<B, 'Result'> {
  unwrapList(response, 'Items');
  unwrapTotal(response);
  return withoutResult(response.body);
}

export function unwrapTotal(response: ApiResponse<{ Total: number }>): number {
  const total = unwrap(response, 'Total');
  if (!Number.isSafeInteger(total) || total < 0) {
    throw responseError(response, "has no valid 'Total'");
  }
  return total;
}

export function responseError(response: ApiResponse<unknown>, problem: string): OktopostError {
  const { request, statusCode, requestId } = response;
  return new OktopostError(
    `The response from ${request} (status ${statusCode}) ${problem}`,
    statusCode,
    { requestId },
  );
}

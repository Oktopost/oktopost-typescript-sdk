import { OktopostError } from './errors.js';
import type { ApiResponse } from './base-client.js';

/**
 * Returns `body[key]`, and throws an `OktopostError` naming the request and the key when the
 * response has no such key. Use it only for a key the endpoint sends in every successful response:
 * the API leaves some keys out on success (for example `Data` after the last approval of a
 * workflow item), and those must be read directly.
 */
export function unwrap<B extends object, K extends keyof B & string>(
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
  const value = unwrap(response, key);
  if (!Array.isArray(value)) {
    throw responseError(response, `has no list in '${key}'`);
  }
  return value;
}

function responseError(response: ApiResponse<unknown>, problem: string): OktopostError {
  const { request, statusCode, requestId } = response;
  return new OktopostError(
    `The response from ${request} (status ${statusCode}) ${problem}`,
    statusCode,
    { requestId },
  );
}

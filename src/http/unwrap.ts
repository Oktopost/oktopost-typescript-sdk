import { OktopostError } from './errors.js';

interface ResponseOrigin {
  request: string;
  statusCode: number;
  requestId?: string;
}

const originOf = new WeakMap<object, ResponseOrigin>();

export function rememberOrigin(
  body: object,
  method: string,
  path: string,
  statusCode: number,
  requestId?: string,
): void {
  originOf.set(body, { request: `${method} ${path}`, statusCode, requestId });
}

/**
 * Returns `body[key]`, and throws an `OktopostError` naming the request and the key when the
 * response has no such key. Use it only for a key the endpoint sends in every successful response:
 * the API leaves some keys out on success (for example `Data` after the last approval of a
 * workflow item), and those must be read directly.
 */
export function unwrap<B extends object, K extends keyof B & string>(body: B, key: K): B[K] {
  if (!Object.hasOwn(body, key)) {
    const origin = originOf.get(body);
    const from = origin ? ` from ${origin.request} (status ${origin.statusCode})` : '';
    throw new OktopostError(`The response${from} has no '${key}'`, origin?.statusCode, {
      requestId: origin?.requestId,
    });
  }
  return body[key];
}

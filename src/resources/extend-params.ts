import { isPlainObject } from '../http/base-client.js';

/**
 * A copy of `params` with `added`, which wins. Copy a caller's parameters only with this: a spread
 * of a `Map`, a `Date` or a Promise is an empty object, which would go out as a call without
 * parameters. Anything but a plain object is returned as it is, for the encoder to refuse.
 */
export function extendParams<P extends object, A extends object>(
  params: P | null | undefined,
  added: A,
): P & A {
  const extended = params == null || isPlainObject(params) ? { ...params, ...added } : params;
  return extended as P & A;
}

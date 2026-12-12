import { extendParams } from './extend-params.js';

/**
 * `params` with `''` in place of an empty list in `key`. The form encoder sends nothing for `[]`,
 * and the API reads a missing parameter as "not given" but an empty one as "none".
 */
export function sendEmptyList<P extends object>(
  params: P | undefined,
  key: keyof P,
): object | undefined {
  const list: unknown = params?.[key];
  return Array.isArray(list) && list.length === 0 ? extendParams(params, { [key]: '' }) : params;
}

/** The map the API sent: it sends an empty one as `[]`. */
export function toMap<M extends object>(sent: M | []): M | Record<string, never> {
  return Array.isArray(sent) ? {} : sent;
}

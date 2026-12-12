import { describeValue } from './describe-value.js';
import { OktopostArgumentError } from './errors.js';

export const LONE_SURROGATE = /\p{Surrogate}/u;

/**
 * Builds a request path such as path`/campaign/${id}`, encoding each value as one segment. URL
 * resolution removes a `.` or `..` segment, so those throw.
 */
export function path(strings: TemplateStringsArray, ...values: string[]): string {
  return strings.reduce(
    (built, part, index) => `${built}${segment(values[index - 1], strings)}${part}`,
  );
}

export function requireId(value: unknown, action: string): string | number | bigint {
  if (typeof value === 'bigint' || (typeof value === 'number' && Number.isFinite(value))) {
    return value;
  }
  if (typeof value === 'string' && value !== '') {
    if (LONE_SURROGATE.test(value)) {
      throw idError(
        action,
        `${describeValue(value)}, a string with a lone surrogate, which is not well-formed Unicode`,
      );
    }
    return value;
  }
  const kind = value === '' ? 'an empty string' : describeValue(value);
  throw idError(action, `${kind}: pass a non-empty string, a finite number or a bigint`);
}

function segment(value: unknown, strings: TemplateStringsArray): string {
  const action = `build the request path ${strings.join('{}')}`;
  if (value === '.' || value === '..') {
    throw idError(
      action,
      `"${value}", a dot segment that URL resolution removes, which would send the request to ` +
        'another endpoint',
    );
  }
  return encodeURIComponent(String(requireId(value, action)));
}

function idError(action: string, problem: string): OktopostArgumentError {
  return new OktopostArgumentError(`Cannot ${action}: the value is ${problem}`);
}

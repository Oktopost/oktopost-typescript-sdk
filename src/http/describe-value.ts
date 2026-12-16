const SHOWN_LENGTH = 40;
const UNESCAPED_BY_JSON = /[\u007f-\u009f\u2028\u2029]/g;

export function describeValue(value: unknown): string {
  switch (typeof value) {
    case 'string':
      return `"${printable(value)}"`;
    case 'number':
    case 'bigint':
    case 'boolean':
    case 'undefined':
      return String(value);
    case 'symbol':
    case 'function':
      return `a ${typeof value}`;
  }
  return value === null ? 'null' : describeObject(value as object);
}

/** `instanceof Date` misses a Date from another realm; the internal slot check does not. */
export function isDate(value: unknown): boolean {
  try {
    Date.prototype.getTime.call(value);
    return true;
  } catch {
    return false;
  }
}

function describeObject(value: object): string {
  try {
    if (Array.isArray(value)) {
      return 'an array';
    }
    if (isDate(value)) {
      return 'a Date';
    }
    const prototype = Object.getPrototypeOf(value) as object | null;
    const constructor: unknown =
      prototype === null
        ? undefined
        : Object.getOwnPropertyDescriptor(prototype, 'constructor')?.value;
    if (typeof constructor !== 'function' || constructor.prototype !== prototype) {
      return 'an object';
    }
    const name: unknown = constructor.name;
    return typeof name === 'string' && name !== '' && name !== 'Object'
      ? `an instance of ${printable(name)}`
      : 'an object';
  } catch {
    return 'an object';
  }
}

function printable(text: string): string {
  const capped = text.length > SHOWN_LENGTH ? `${text.slice(0, SHOWN_LENGTH)}…` : text;
  return JSON.stringify(capped)
    .slice(1, -1)
    .replace(UNESCAPED_BY_JSON, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

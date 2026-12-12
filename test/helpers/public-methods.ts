import type { Oktopost } from '../../src/client.js';
import { BaseResource } from '../../src/resources/base-resource.js';

export function publicMethodNames(client: Oktopost): string[] {
  const names = new Set<string>();
  const visit = (name: string, value: unknown) => {
    if (value === null || typeof value !== 'object') return;
    if (value instanceof BaseResource) {
      for (
        let owner: object = value;
        owner !== BaseResource.prototype;
        owner = Object.getPrototypeOf(owner) as object
      ) {
        for (const key of Object.getOwnPropertyNames(owner)) {
          const member: unknown = Object.getOwnPropertyDescriptor(owner, key)?.value;
          if (key !== 'constructor' && typeof member === 'function') {
            names.add(`${name}.${key}`);
          }
        }
      }
    }
    for (const [key, child] of Object.entries(value)) {
      visit(name === '' ? key : `${name}.${key}`, child);
    }
  };
  visit('', client);
  return [...names];
}

function methodOf(
  client: Oktopost,
  name: string,
): { resource: Record<string, unknown>; method: (...args: unknown[]) => unknown } {
  const keys = name.split('.');
  const key = keys.pop() as string;
  const resource = keys.reduce<Record<string, unknown>>(
    (node, child) => node[child] as Record<string, unknown>,
    client as unknown as Record<string, unknown>,
  );
  return { resource, method: resource[key] as (...args: unknown[]) => unknown };
}

export function callByName(client: Oktopost, name: string, args: unknown[]): unknown {
  const { resource, method } = methodOf(client, name);
  return method.apply(resource, args);
}

export function parameterNames(client: Oktopost, name: string): string[] {
  const list = /\(([^)]*)\)/.exec(methodOf(client, name).method.toString())?.[1] ?? '';
  return list
    .split(',')
    .map((parameter) => parameter.trim())
    .filter((parameter) => parameter !== '');
}

/** What `call` fails with, if it does; an iterator is asked for its first item. */
export async function settle(call: () => unknown): Promise<unknown> {
  try {
    const result = call();
    if (result !== null && typeof result === 'object' && Symbol.asyncIterator in result) {
      await (result as AsyncIterable<unknown>)[Symbol.asyncIterator]().next();
    } else {
      await result;
    }
    return undefined;
  } catch (error) {
    return error;
  }
}

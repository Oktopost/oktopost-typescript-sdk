import { vi } from 'vitest';
import type {
  ApiResponse,
  BaseHttpClient,
  HttpMethod,
  RequestOptions,
} from '../../src/http/base-client.js';

/**
 * A `BaseHttpClient` whose public verbs are mocks. Resources send through `send`, which this fake
 * answers by calling the verb a caller of the public API would use, with the same arguments
 * (`get(path)`, `get(path, query)`, `post(path, body)`, `delete(path, query)`, and
 * `request(method, path, options)` for anything else), so a test stubs and asserts per verb.
 */
export function createMockHttpClient(): BaseHttpClient {
  const verbs = {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    request: vi.fn(),
  };

  const callVerb = (method: HttpMethod, path: string, options?: RequestOptions): unknown => {
    if (options === undefined) {
      return method === 'POST' ? verbs.post(path) : verbs[verbFor(method)](path);
    }
    const keys = Object.keys(options);
    if (method === 'POST' && keys.length === 1 && keys[0] === 'body') {
      return verbs.post(path, options.body);
    }
    if (method !== 'POST' && keys.length === 1 && keys[0] === 'query') {
      return verbs[verbFor(method)](path, options.query);
    }
    return verbs.request(method, path, options);
  };

  const send = async (
    method: HttpMethod,
    path: string,
    options?: RequestOptions,
  ): Promise<ApiResponse<unknown>> => ({
    body: await callVerb(method, path, options),
    request: `${method} ${path}`,
    statusCode: 200,
  });

  return { ...verbs, send } as unknown as BaseHttpClient;
}

function verbFor(method: Exclude<HttpMethod, 'POST'>): 'get' | 'put' | 'delete' {
  return method === 'GET' ? 'get' : method === 'PUT' ? 'put' : 'delete';
}

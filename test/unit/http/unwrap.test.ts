import { describe, it, expect } from 'vitest';
import { OktopostError } from '../../../src/http/errors.js';
import { createFakeApi } from '../../helpers/fake-api.js';

describe('a successful response without the key the method reads', () => {
  it('throws an OktopostError naming the request and the key', async () => {
    // JsonResponse::success() (library/Oktopost/Web/JsonResponse.php:200-203) carries no named key.
    const api = createFakeApi([{ Result: true }]);

    const error = await api.client.account.users.get('00A000000000001').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostError);
    expect(error).toMatchObject({
      message: "The response from GET /user/00A000000000001 (status 200) has no 'User'",
      statusCode: 200,
    });
  });
});

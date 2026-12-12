import {
  OktopostError,
  OktopostApiError,
  OktopostAuthError,
  OktopostPermissionError,
  OktopostNotFoundError,
  OktopostRateLimitError,
  OktopostTimeoutError,
  errorFromResponse,
} from '../../../src/http/errors.js';

describe('OktopostError', () => {
  it('sets message and name', () => {
    const error = new OktopostError('test error');
    expect(error.message).toBe('test error');
    expect(error.name).toBe('OktopostError');
    expect(error.statusCode).toBeUndefined();
  });

  it('sets statusCode when provided', () => {
    const error = new OktopostError('test', 500);
    expect(error.statusCode).toBe(500);
  });

  it('is instanceof Error', () => {
    const error = new OktopostError('test');
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(OktopostError);
  });
});

describe('OktopostApiError', () => {
  it('sets message, statusCode, errors, codes and request id', () => {
    const errors = { Post: { License: 'Your license does not include Publishing' } };
    const codes = { Post: { License: 30004 } };
    const error = new OktopostApiError('api error', 400, { errors, codes, requestId: 'r7Kq2xPa' });
    expect(error).toMatchObject({
      message: 'api error',
      statusCode: 400,
      errors,
      codes,
      messages: ['Your license does not include Publishing'],
      requestId: 'r7Kq2xPa',
      name: 'OktopostApiError',
    });
  });

  it('extends OktopostError', () => {
    const error = new OktopostApiError('test', 400);
    expect(error).toBeInstanceOf(OktopostError);
    expect(error).toBeInstanceOf(OktopostApiError);
  });

  it('errors field is optional', () => {
    const error = new OktopostApiError('test', 400);
    expect(error.errors).toBeUndefined();
  });

  describe('errorFromResponse', () => {
    it('creates the error of the status from API response with Errors', () => {
      const data = { Errors: { API: { Error: 'Not found' } } };
      const error = errorFromResponse({ request: 'GET /me', statusCode: 404, body: data });
      expect(error).toBeInstanceOf(OktopostNotFoundError);
      expect(error.message).toBe('Not found');
      expect(error.statusCode).toBe(404);
      expect(error.errors).toEqual(data.Errors);
    });

    it('uses default message for a failure without errors', () => {
      // JsonResponse::failSilently() (library/Oktopost/Web/JsonResponse.php:159-162).
      const error = errorFromResponse({
        request: 'GET /me',
        statusCode: 400,
        body: { Result: false },
      });
      expect(error.message).toBe('Unknown API error');
    });

    it('uses default message for an empty Errors list', () => {
      // ErrorController (api/modules/default/controllers/ErrorController.php:40-43) after an
      // exception that added no error.
      const error = errorFromResponse({
        request: 'GET /me',
        statusCode: 500,
        body: { Result: false, Errors: [] },
      });
      expect(error).toMatchObject({ message: 'Unknown API error', errors: undefined });
    });

    it('creates a plan OktopostRateLimitError for a body carrying Errors.API.RateLimit', () => {
      // OktoRestController::validateApiLimit (OktoRestController.php:180-192) answers 400.
      const error = errorFromResponse({
        request: 'GET /me',
        statusCode: 400,
        body: { Result: false, Errors: { API: { RateLimit: 'Rate limit exceeded' } } },
      });
      expect(error).toBeInstanceOf(OktopostRateLimitError);
      expect(error).toMatchObject({ statusCode: 400, limit: 'plan', retryAfter: undefined });
    });

    it('uses the first message the API sent', () => {
      const error = errorFromResponse({
        request: 'GET /me',
        statusCode: 400,
        body: { Errors: { Name: { Required: 'Name is required' } } },
      });
      expect(error.message).toBe('Name is required');
    });
  });
});

describe('OktopostAuthError', () => {
  it('has correct defaults', () => {
    const error = new OktopostAuthError();
    expect(error.message).toBe(
      'Unauthorized: the API refused the credentials or access to this resource',
    );
    expect(error.statusCode).toBe(401);
    expect(error.name).toBe('OktopostAuthError');
  });

  it('accepts custom message', () => {
    const error = new OktopostAuthError('custom auth error');
    expect(error.message).toBe('custom auth error');
  });

  it('extends OktopostApiError', () => {
    expect(new OktopostAuthError()).toBeInstanceOf(OktopostApiError);
    expect(new OktopostAuthError()).toBeInstanceOf(OktopostError);
  });
});

describe('OktopostPermissionError', () => {
  it('has correct defaults', () => {
    const error = new OktopostPermissionError();
    expect(error.message).toBe('Insufficient permissions for this resource');
    expect(error.statusCode).toBe(403);
    expect(error.name).toBe('OktopostPermissionError');
  });

  it('extends OktopostApiError', () => {
    expect(new OktopostPermissionError()).toBeInstanceOf(OktopostApiError);
    expect(new OktopostPermissionError()).toBeInstanceOf(OktopostError);
  });
});

describe('OktopostNotFoundError', () => {
  it('has correct defaults', () => {
    const error = new OktopostNotFoundError();
    expect(error.message).toBe('The requested resource was not found');
    expect(error.statusCode).toBe(404);
    expect(error.name).toBe('OktopostNotFoundError');
  });

  it('extends OktopostApiError', () => {
    expect(new OktopostNotFoundError()).toBeInstanceOf(OktopostApiError);
  });
});

describe('OktopostRateLimitError', () => {
  it('has correct defaults', () => {
    const error = new OktopostRateLimitError();
    expect(error.message).toBe('Rate limit exceeded');
    expect(error.statusCode).toBe(429);
    expect(error.name).toBe('OktopostRateLimitError');
    expect(error.limit).toBe('burst');
    expect(error.retryAfter).toBeUndefined();
  });

  describe('errorFromResponse', () => {
    it.each([
      ['RateLimit', 'plan'],
      ['BurstLimit', 'burst'],
      ['UnknownLimit', 'burst'],
    ])('maps Errors.API.%s to limit %s', (code, limit) => {
      const error = errorFromResponse({
        request: 'GET /me',
        statusCode: 429,
        body: { Errors: { API: { [code]: 'Limit reached' } } },
      });
      expect(error).toMatchObject({ message: 'Limit reached', limit });
    });

    it.each([
      ['30', 30],
      [' 7 ', 7],
      ['0', 0],
      ['Wed, 25 Nov 2026 12:00:42 GMT', undefined],
      ['soon', undefined],
      ['1.5', undefined],
      ['-1', undefined],
      ['9007199254740992', undefined],
      ['', undefined],
      [null, undefined],
    ])('reads the Retry-After header %j as %j seconds', (header, expected) => {
      const error = errorFromResponse({
        request: 'GET /me',
        statusCode: 429,
        body: undefined,
        retryAfter: header,
      });
      expect(error).toMatchObject({ retryAfter: expected });
    });

    it('reads the delay from the Retry-After header', () => {
      const error = errorFromResponse({
        request: 'GET /me',
        statusCode: 429,
        body: undefined,
        text: 'Too Many Requests',
        retryAfter: '7',
      });
      expect(error).toMatchObject({ message: 'Too Many Requests', limit: 'burst', retryAfter: 7 });
    });
  });

  it('extends OktopostApiError', () => {
    expect(new OktopostRateLimitError()).toBeInstanceOf(OktopostApiError);
    expect(new OktopostRateLimitError()).toBeInstanceOf(OktopostError);
  });
});

describe('OktopostTimeoutError', () => {
  it('has correct defaults', () => {
    const error = new OktopostTimeoutError();
    expect(error.message).toBe('Request timed out');
    expect(error.name).toBe('OktopostTimeoutError');
    expect(error.statusCode).toBeUndefined();
  });

  it('accepts custom message', () => {
    const error = new OktopostTimeoutError('custom timeout');
    expect(error.message).toBe('custom timeout');
  });

  it('extends OktopostError', () => {
    expect(new OktopostTimeoutError()).toBeInstanceOf(OktopostError);
  });
});

import { describe, it, expect } from 'vitest';
import { OktopostError } from '../../../../src/http/errors.js';
import { UploadsResource } from '../../../../src/resources/publishing/uploads.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('UploadsResource', () => {
  it('get calls GET /upload/{id}', async () => {
    const http = createMockHttpClient();
    const uploads = new UploadsResource(http);
    const mockUpload = { Id: 'up1', Status: 'complete', Name: 'video.mp4' };
    (http.get as any).mockResolvedValue({ Result: true, Upload: mockUpload });

    const result = await uploads.get('up1');

    expect(http.get).toHaveBeenCalledWith('/upload/up1');
    expect(result).toEqual(mockUpload);
  });

  it('list calls GET /upload with params', async () => {
    const http = createMockHttpClient();
    const uploads = new UploadsResource(http);
    const mockResponse = { Result: true, Items: [{ Id: 'up1' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await uploads.list({ status: 'complete' });

    expect(http.get).toHaveBeenCalledWith('/upload', { status: 'complete' });
    expect(result).toEqual({ Items: [{ Id: 'up1' }], Total: 1 });
  });

  it('listAll yields all items', async () => {
    const http = createMockHttpClient();
    const uploads = new UploadsResource(http);
    (http.get as any).mockResolvedValueOnce({
      Result: true,
      Items: [{ Id: '1' }],
      Total: 1,
    });

    const items = [];
    for await (const item of uploads.listAll()) {
      items.push(item);
    }

    expect(items).toHaveLength(1);
  });

  it('create calls POST /upload', async () => {
    const http = createMockHttpClient();
    const uploads = new UploadsResource(http);
    const mockUpload = { Id: 'up2', Status: 'pending' };
    (http.post as any).mockResolvedValue({ Result: true, Upload: mockUpload });

    const result = await uploads.create({ source: 'https://example.com/video.mp4', name: 'video.mp4' });

    expect(http.post).toHaveBeenCalledWith('/upload', { source: 'https://example.com/video.mp4', name: 'video.mp4' });
    expect(result).toEqual(mockUpload);
  });

});

describe('media.uploads.validateVideo at the fetch boundary', () => {
  const API = 'https://api.oktopost.com/v2';

  it('returns each network rule a video breaks, and an empty object where it breaks none', async () => {
    // VideoProcessor::validateForAllNetworks (VideoProcessor.php:282-297) starts every network at
    // errors [] and replaces it with Error::errors()[$network], keyed by the rule
    // (VideoValidator.php:43-54; the message from Duration.php:44-46).
    const tooLong = { duration: 'Video duration cannot exceed 2 minutes 20 seconds' };
    const api = createFakeApi([
      {
        Result: true,
        Validations: {
          Facebook: { isValid: true, errors: [] },
          Twitter: { isValid: false, errors: tooLong },
        },
      },
    ]);

    const result = await api.client.media.uploads.validateVideo('00M000000000001');

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/video-validate/00M000000000001` },
    ]);
    expect(result).toEqual({
      Facebook: { isValid: true, errors: {} },
      Twitter: { isValid: false, errors: tooLong },
    });
  });

  it('resolves to null while the video is still being processed', async () => {
    // VideoValidateController.php:65-68: fail(['Please try again later']), which JsonResponse turns
    // into a 400 (JsonResponse.php:68-74,175-195).
    const api = createFakeApi([
      Response.json({ Result: false, Errors: ['Please try again later'] }, { status: 400 }),
    ]);

    await expect(api.client.media.uploads.validateVideo('00M000000000001')).resolves.toBeNull();
  });

  it('still throws any other 400', async () => {
    // Only the message VideoValidateController.php:67 sends means "still processing".
    const api = createFakeApi([
      Response.json({ Result: false, Errors: { API: { Error: 'Bad request' } } }, { status: 400 }),
    ]);

    await expect(api.client.media.uploads.validateVideo('00M000000000001')).rejects.toMatchObject({
      name: 'OktopostApiError',
      statusCode: 400,
      message: 'Bad request',
    });
  });
});

describe('media.uploads.list at the fetch boundary', () => {
  const API = 'https://api.oktopost.com/v2';
  const source = 'https://cdn.example.com/videos/launch%20day+final.mp4';
  // UploadController.php:106-123 formats each upload; Source is the URL as it was created.
  const upload = {
    Id: '0up000000000001',
    Created: '2026-12-01 09:00:00',
    Modified: '2026-12-01 09:01:20',
    CreatedBy: '00A000000000001',
    Status: 'complete',
    Name: 'launch day final.mp4',
    MimeType: 'video/mp4',
    TotalSize: 17839845,
    Downloaded: 17839845,
    Source: source,
    LastError: null,
    Attempts: 0,
    MediaId: '026000000000001',
  };
  // UploadController.php:150 runs urldecode() on the value PHP has already decoded into $_GET.
  // PHP's urldecode() turns `+` into a space and `%` with two hex digits into that byte, and keeps
  // every other byte (ext/standard/url.c, php_url_decode).
  const urldecode = (value: string): string => {
    const bytes = Buffer.from(value, 'utf8');
    const decoded: number[] = [];
    for (let i = 0; i < bytes.length; i++) {
      const hex = bytes.subarray(i + 1, i + 3).toString('latin1');
      if (bytes[i] === 0x2b) {
        decoded.push(0x20);
      } else if (bytes[i] === 0x25 && /^[0-9a-f]{2}$/i.test(hex)) {
        decoded.push(parseInt(hex, 16));
        i += 2;
      } else {
        decoded.push(bytes[i]);
      }
    }
    return Buffer.from(decoded).toString('utf8');
  };
  const sentSource = (url: string) => new URL(url).searchParams.get('source') ?? '';

  it('escapes % and + in source, so the URL arrives as it was created', async () => {
    const api = createFakeApi([{ Result: true, Items: [upload], Total: 1 }]);

    const page = await api.client.media.uploads.list({ source, status: 'complete' });

    expect(api.requests[0].method).toBe('GET');
    expect(api.requests[0].url).toBe(
      `${API}/upload?source=https%3A%2F%2Fcdn.example.com%2Fvideos%2Flaunch%252520day%252Bfinal.mp4&status=complete`,
    );
    expect(urldecode(sentSource(api.requests[0].url))).toBe(source);
    expect(page).toEqual({ Items: [upload], Total: 1 });
  });

  it.each([
    ['a query string and a fragment', 'https://cdn.example.com/v.mp4?a=1&b=two#t=10'],
    ['spaces', 'https://cdn.example.com/launch day final.mp4'],
    ['non-ASCII text', 'https://cdn.example.com/vidéo-🎬.mp4'],
    ['a semicolon and a comma', 'https://cdn.example.com/a;b,c.mp4'],
  ])('sends a URL with %s as it is', async (_, plain) => {
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    await api.client.media.uploads.list({ source: plain });

    expect(sentSource(api.requests[0].url)).toBe(plain);
    expect(urldecode(sentSource(api.requests[0].url))).toBe(plain);
  });

  it('keeps an encoded sequence in the URL as it was created', async () => {
    const encoded = 'https://cdn.example.com/caf%C3%A9/a%2520b+c.mp4';
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    await api.client.media.uploads.list({ source: encoded });

    expect(sentSource(api.requests[0].url)).toBe(
      'https://cdn.example.com/caf%25C3%25A9/a%252520b%2Bc.mp4',
    );
    expect(urldecode(sentSource(api.requests[0].url))).toBe(encoded);
  });

  it('keeps a long URL without % or + at its length, under the 2000 bytes the API reads', async () => {
    // UploadController.php:150 reads getString('source', 2000) and answers 400 above it.
    const long = `https://cdn.example.com/${'a/'.repeat(700)}v.mp4`;
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    await api.client.media.uploads.list({ source: long });

    expect(long).toHaveLength(1429);
    expect(Buffer.byteLength(sentSource(api.requests[0].url))).toBe(1429);
  });

  it('listAll escapes it the same way', async () => {
    const api = createFakeApi([{ Result: true, Items: [upload], Total: 1 }]);

    const uploads = [];
    for await (const item of api.client.media.uploads.listAll({ source })) {
      uploads.push(item);
    }

    expect(urldecode(sentSource(api.requests[0].url))).toBe(source);
    expect(uploads).toEqual([upload]);
  });

  it('rejects a source with a lone surrogate before sending', async () => {
    const broken = 'https://cdn.example.com/\ud83c.mp4';
    const api = createFakeApi([]);

    const error = await api.client.media.uploads.list({ source: broken }).catch((e: unknown) => e);
    const fromListAll = await api.client.media.uploads
      .listAll({ source: broken })
      .next()
      .catch((e: unknown) => e);

    for (const rejected of [error, fromListAll]) {
      expect(rejected).toBeInstanceOf(OktopostError);
      expect(rejected).toMatchObject({
        message: expect.stringMatching(
          /^Cannot send params\.source of GET \/upload, which is .*, a string with a lone surrogate/,
        ),
      });
    }
    expect(api.requests).toEqual([]);
  });
});

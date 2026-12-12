import { describe, it, expect } from 'vitest';
import { OktopostArgumentError } from '../../../../src/http/errors.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { upload } from '../../../fixtures/media/uploads.js';

const API = 'https://api.oktopost.com/v2';

describe('media.uploads', () => {
  it('get reads the upload at its path', async () => {
    // UploadController.php:175-192 loads the upload by id.
    const api = createFakeApi([{ Result: true, Upload: upload }]);

    const result = await api.client.media.uploads.get(upload.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/upload/0up000000000001`, body: undefined },
    ]);
    expect(result).toEqual(upload);
  });

  it('list sends its status and paging, and returns the page', async () => {
    // UploadController.php:147-173 reads status, _page and _count (1 to 100).
    const failed = {
      ...upload,
      Id: '0up000000000002',
      Status: 'failed' as const,
      Downloaded: 0,
      LastError: 'The file could not be downloaded',
      Attempts: 3,
      MediaId: null,
    };
    const api = createFakeApi([{ Result: true, Items: [failed], Total: 101 }]);

    const page = await api.client.media.uploads.list({ status: 'failed', _page: 1, _count: 100 });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/upload?status=failed&_page=1&_count=100`, body: undefined },
    ]);
    expect(page).toEqual({ Items: [failed], Total: 101 });
  });

  it('create posts the source once encoded, since the API reads it without decoding again', async () => {
    // UploadController.php:194-218 reads source, name and mimeType as they are and answers the
    // pending upload, whose size MediaUploader::createUpload sets to -1 until the download starts
    // (MediaUploader.php:255-258; RemoteUpload.php:76-93 for the other defaults).
    const pending = {
      ...upload,
      Modified: upload.Created,
      Status: 'pending' as const,
      TotalSize: -1,
      Downloaded: 0,
      MediaId: null,
    };
    const api = createFakeApi([{ Result: true, Upload: pending }]);

    const result = await api.client.media.uploads.create({
      source: upload.Source,
      name: 'launch day final.mp4',
      mimeType: 'video/mp4',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/upload`,
        body:
          'source=https%3A%2F%2Fcdn.example.com%2Fvideos%2Flaunch%2520day%2Bfinal.mp4' +
          '&name=launch+day+final.mp4&mimeType=video%2Fmp4',
      },
    ]);
    expect(result).toEqual(pending);
  });
});

describe('media.uploads.validateVideo', () => {
  it('returns each network rule a video breaks, and an empty object where it breaks none', async () => {
    // VideoProcessor::validateForAllNetworks (VideoProcessor.php:282-297) starts every network at
    // errors [] and replaces it with Error::errors()[$network], keyed by the rule
    // (VideoValidator.php:43-54; the message from Duration.php:44-46). The id is the media's
    // (VideoValidateController.php:18-23, IMediaModule::resolve).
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

    const result = await api.client.media.uploads.validateVideo('026000000000002');

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/video-validate/026000000000002`, body: undefined },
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

    await expect(api.client.media.uploads.validateVideo('026000000000002')).resolves.toBeNull();
  });

  it('still throws any other 400', async () => {
    // Only the message VideoValidateController.php:67 sends means "still processing".
    const api = createFakeApi([
      Response.json({ Result: false, Errors: { API: { Error: 'Bad request' } } }, { status: 400 }),
    ]);

    await expect(api.client.media.uploads.validateVideo('026000000000002')).rejects.toMatchObject({
      name: 'OktopostApiError',
      statusCode: 400,
      message: 'Bad request',
    });
  });
});

describe('media.uploads.list source', () => {
  const source = upload.Source;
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
      expect(rejected).toBeInstanceOf(OktopostArgumentError);
      expect(rejected).toMatchObject({
        message: expect.stringMatching(
          /^Cannot send params\.source of GET \/upload, which is .*, a string with a lone surrogate/,
        ),
      });
    }
    expect(api.requests).toEqual([]);
  });
});

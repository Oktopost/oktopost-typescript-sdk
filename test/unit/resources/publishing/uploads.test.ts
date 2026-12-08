import { describe, it, expect } from 'vitest';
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
    expect(result).toEqual(mockResponse);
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

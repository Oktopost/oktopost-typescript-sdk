import { describe, it, expect } from 'vitest';
import { MediaResource } from '../../../../src/resources/publishing/media.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('MediaResource', () => {
  it('get calls GET /media/{id}', async () => {
    const http = createMockHttpClient();
    const media = new MediaResource(http);
    const mockMedia = { Id: 'med1', Type: 'Image', Name: 'photo.jpg' };
    (http.get as any).mockResolvedValue({ Result: true, Media: mockMedia });

    const result = await media.get('med1');

    expect(http.get).toHaveBeenCalledWith('/media/med1');
    expect(result).toEqual(mockMedia);
  });

  it('list calls GET /media with params', async () => {
    const http = createMockHttpClient();
    const media = new MediaResource(http);
    const mockResponse = { Result: true, Items: [{ Id: 'med1' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await media.list({ type: 'Image' });

    expect(http.get).toHaveBeenCalledWith('/media', { type: 'Image' });
    expect(result).toEqual({ Items: [{ Id: 'med1' }], Total: 1 });
  });

  it('list forwards folderId to filter by folder', async () => {
    const http = createMockHttpClient();
    const media = new MediaResource(http);
    (http.get as any).mockResolvedValue({ Result: true, Items: [], Total: 0 });

    await media.list({ folderId: '035000000000001' });

    expect(http.get).toHaveBeenCalledWith('/media', { folderId: '035000000000001' });
  });

  it('list forwards an empty folderId for root-level media', async () => {
    const http = createMockHttpClient();
    const media = new MediaResource(http);
    (http.get as any).mockResolvedValue({ Result: true, Items: [], Total: 0 });

    await media.list({ folderId: '' });

    expect(http.get).toHaveBeenCalledWith('/media', { folderId: '' });
  });

  it('listAll yields all items', async () => {
    const http = createMockHttpClient();
    const media = new MediaResource(http);
    (http.get as any).mockResolvedValueOnce({
      Result: true,
      Items: [{ Id: '1' }],
      Total: 1,
    });

    const items = [];
    for await (const item of media.listAll()) {
      items.push(item);
    }

    expect(items).toHaveLength(1);
  });

  it('create calls POST /media', async () => {
    const http = createMockHttpClient();
    const media = new MediaResource(http);
    const mockMedia = { Id: 'med2', Type: 'ImageUrl' };
    (http.post as any).mockResolvedValue({ Result: true, Media: mockMedia });

    const result = await media.create({ resource: 'https://example.com/photo.jpg' });

    expect(http.post).toHaveBeenCalledWith('/media', { resource: 'https://example.com/photo.jpg' });
    expect(result).toEqual(mockMedia);
  });

  it('delete calls DELETE /media/{id}', async () => {
    const http = createMockHttpClient();
    const media = new MediaResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await media.delete('med1');

    expect(http.delete).toHaveBeenCalledWith('/media/med1');
    expect(result).toBeUndefined();
  });
});

describe('media.media at the fetch boundary', () => {
  const API = 'https://api.oktopost.com/v2';
  const FOLDER = '035000000000001';
  // Media::getData: every Media column (Media.php:167-194).
  const media = {
    Id: '026000000000001',
    Created: '2026-11-01 09:00:00',
    Modified: '2026-11-01 09:00:00',
    AccountId: '001000000000001',
    Status: 'valid',
    FolderId: FOLDER,
    CreatedBy: '00A000000000001',
    ModifiedBy: '00A000000000001',
    Type: 'Image',
    Size: 52344,
    Resource: 'https://www.oktopost.com/assets/img/oktopost-og.png',
    Name: 'oktopost-og.png',
    Description: '',
    MimeType: 'image/png',
    VideoId: null,
    VideoPreview: null,
    PreviewFrame: null,
    VideoSubtitle: null,
    IsVisible: 1,
    StorageId: null,
    Width: 1200,
    Height: 630,
    Duration: null,
    Title: null,
    AltText: null,
    Source: 'App',
    FileChecksum: 'd41d8cd98f00b204e9800998ecf8427e',
  };

  it('create puts the media in a folder, as the docs example does', async () => {
    // MediaController.php:95-114: folderId (:99-105, '' for the root) goes to IMediaModule::resolve.
    const api = createFakeApi([{ Result: true, Media: media }]);

    const created = await api.client.media.media.create({
      resource: 'https://www.oktopost.com/assets/img/oktopost-og.png',
      folderId: FOLDER,
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/media` }]);
    expect([...new URLSearchParams(api.requests[0].body)]).toEqual([
      ['resource', 'https://www.oktopost.com/assets/img/oktopost-og.png'],
      ['folderId', FOLDER],
    ]);
    expect(created).toEqual(media);
  });

  it('update moves the media with POST, which the API routes to its update action', async () => {
    // MediaController.php:121-161: folderId is read from the form body when present and the media
    // is read back; POST /media/:id reaches putAction (Zend_Rest_Route), and a PUT body is never read.
    const api = createFakeApi([{ Result: true, Media: media }]);

    const moved = await api.client.media.media.update(media.Id, { folderId: FOLDER });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/media/${media.Id}`, body: `folderId=${FOLDER}` },
    ]);
    expect(moved).toEqual(media);
  });

  it('update with an empty folderId moves the media to the root', async () => {
    // MediaController.php:129-133: an empty folderId is the root (null).
    const api = createFakeApi([{ Result: true, Media: { ...media, FolderId: null } }]);

    const moved = await api.client.media.media.update(media.Id, { folderId: '' });

    expect(api.requests[0].body).toBe('folderId=');
    expect(moved.FolderId).toBeNull();
  });
});

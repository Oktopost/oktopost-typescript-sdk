import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { mediaItem } from '../../../fixtures/media/media.js';

const API = 'https://api.oktopost.com/v2';
const FOLDER = mediaItem.FolderId;

describe('media.media', () => {
  it('get reads the media at its path', async () => {
    // MediaController.php:75-79.
    const api = createFakeApi([{ Result: true, Media: mediaItem }]);

    const result = await api.client.media.media.get(mediaItem.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/media/026000000000001`, body: undefined },
    ]);
    expect(result).toEqual(mediaItem);
  });

  it('list sends its search, type, folder and paging, and returns the page', async () => {
    // MediaController.php:84-88 hands every parameter to QueryMedia, which reads q, type (a comma
    // list), folderId, _page and _count (QueryMedia.php:56-100, 110-130).
    const second = { ...mediaItem, Id: '026000000000002', Name: 'launch-banner.png' };
    const api = createFakeApi([{ Result: true, Items: [mediaItem, second], Total: 52 }]);

    const page = await api.client.media.media.list({
      q: 'launch',
      type: 'Image',
      folderId: FOLDER,
      _page: 1,
      _count: 50,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/media?q=launch&type=Image&folderId=035000000000001&_page=1&_count=50`,
        body: undefined,
      },
    ]);
    expect(page).toEqual({ Items: [mediaItem, second], Total: 52 });
  });

  // QueryMedia.php:87-91 filters by folder whenever folderId is present, an empty one being the root.
  it.each([
    { scope: 'one folder', folderId: FOLDER, query: 'folderId=035000000000001', row: mediaItem },
    { scope: 'the root', folderId: '', query: 'folderId=', row: { ...mediaItem, FolderId: null } },
  ])('list sends folderId to list $scope', async ({ folderId, query, row }) => {
    const api = createFakeApi([{ Result: true, Items: [row], Total: 1 }]);

    const page = await api.client.media.media.list({ folderId });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/media?${query}`, body: undefined },
    ]);
    expect(page).toEqual({ Items: [row], Total: 1 });
  });

  it('create puts the media in a folder, as the docs example does', async () => {
    // MediaController.php:95-114: folderId (:99-105, '' for the root) goes to IMediaModule::resolve.
    const api = createFakeApi([{ Result: true, Media: mediaItem }]);

    const created = await api.client.media.media.create({
      resource: 'https://www.oktopost.com/assets/img/oktopost-og.png',
      folderId: FOLDER,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/media`,
        body: 'resource=https%3A%2F%2Fwww.oktopost.com%2Fassets%2Fimg%2Foktopost-og.png&folderId=035000000000001',
      },
    ]);
    expect(created).toEqual(mediaItem);
  });

  it('update moves the media with POST, which the API routes to its update action', async () => {
    // MediaController.php:121-161: folderId is read from the form body when present and the media
    // is read back; POST /media/:id reaches putAction (Zend_Rest_Route), and a PUT body is never read.
    const moved = { ...mediaItem, FolderId: '035000000000002' };
    const api = createFakeApi([{ Result: true, Media: moved }]);

    const result = await api.client.media.media.update(mediaItem.Id, {
      folderId: '035000000000002',
    });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/media/026000000000001`, body: 'folderId=035000000000002' },
    ]);
    expect(result).toEqual(moved);
  });

  it('update with an empty folderId moves the media to the root', async () => {
    // MediaController.php:129-133: an empty folderId is the root (null).
    const api = createFakeApi([{ Result: true, Media: { ...mediaItem, FolderId: null } }]);

    const moved = await api.client.media.media.update(mediaItem.Id, { folderId: '' });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/media/026000000000001`, body: 'folderId=' },
    ]);
    expect(moved.FolderId).toBeNull();
  });

  it('update without folderId sends none, which leaves the media in its folder', async () => {
    // MediaController.php:126-156: an empty folderId would move it to the root, a missing one is
    // not applied.
    const api = createFakeApi([{ Result: true, Media: mediaItem }]);

    const result = await api.client.media.media.update(mediaItem.Id, {});

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/media/026000000000001`, body: '' },
    ]);
    expect(result).toEqual(mediaItem);
  });
});

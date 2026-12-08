import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

// A folder as GET /media-folder and GET /media-folder/:id read it: four columns and FilesCount, the
// folders and visible media directly in it (MediaFoldersDAO.php:46-90, 188-208, 218-260). Folder ids
// carry 035 (ObjectIds.php:127).
const screenshots = {
  Id: '035000000000002',
  Name: 'Product screenshots',
  FolderId: '035000000000001',
  Created: '2026-11-15 09:30:00',
  FilesCount: 14,
};

// A folder as create and rename answer it: MediaFolder::toArray() (MediaFolder.php:21-33).
const stored = {
  Id: '035000000000003',
  AccountId: '001000000000001',
  Name: 'Campaign assets',
  FolderId: '035000000000001',
  Status: 'valid',
  Created: '2026-12-08 10:00:00',
  Modified: '2026-12-08 10:00:00',
  ModifiedBy: '00A000000000001',
};

describe('media.folders', () => {
  it('list sends the parent folder, search and paging, and returns the page', async () => {
    // MediaFolderController.php:33-62 reads folderId, _page and _count and hands q to
    // MediaFoldersDAO::getFolders.
    const logos = { ...screenshots, Id: '035000000000004', Name: 'Product logos', FilesCount: 0 };
    const api = createFakeApi([{ Result: true, Items: [screenshots, logos], Total: 27 }]);

    const page = await api.client.media.folders.list({
      folderId: '035000000000001',
      q: 'product',
      _page: 1,
      _count: 25,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/media-folder?folderId=035000000000001&q=product&_page=1&_count=25`,
        body: undefined,
      },
    ]);
    expect(page).toEqual({ Items: [screenshots, logos], Total: 27 });
  });

  it('get reads the folder at its path', async () => {
    // MediaFolderController.php:64-76.
    const api = createFakeApi([{ Result: true, Folder: screenshots }]);

    const folder = await api.client.media.folders.get(screenshots.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/media-folder/035000000000002`, body: undefined },
    ]);
    expect(folder).toEqual(screenshots);
  });

  it('create posts the name and the parent folder, and returns the stored folder', async () => {
    // MediaFolderController.php:78-93 reads name (1 to 64 characters) and folderId.
    const api = createFakeApi([{ Result: true, Folder: stored }]);

    const folder = await api.client.media.folders.create({
      name: 'Campaign assets',
      folderId: '035000000000001',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/media-folder`,
        body: 'name=Campaign+assets&folderId=035000000000001',
      },
    ]);
    expect(folder).toEqual(stored);
  });

  it('rename posts the new name to the folder, which the API routes to its update action', async () => {
    // POST /media-folder/:id reaches putAction (MediaFolderController.php:95-114), which reads name
    // and answers MediaFilesModule::rename, the folder's toArray() (MediaFilesModule.php:341-360,
    // MediaFoldersDAO.php:321-329).
    const renamed = { ...stored, Name: 'Launch assets', Modified: '2026-12-08 11:00:00' };
    const api = createFakeApi([{ Result: true, Folder: renamed }]);

    const folder = await api.client.media.folders.rename(stored.Id, 'Launch assets');

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/media-folder/035000000000003`, body: 'name=Launch+assets' },
    ]);
    expect(folder).toEqual(renamed);
  });
});

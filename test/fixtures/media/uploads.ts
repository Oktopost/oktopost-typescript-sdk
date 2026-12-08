import type { Upload } from '../../../src/types/publishing.js';

// An upload as every /upload answer formats it (UploadController.php:106-123): the RemoteUpload
// columns (squids/db/2020/06/23/App_AddRemoteUpload/main.sql:4-21) under the API's names. Source is
// the URL as the upload was created with it.
export const upload = {
  Id: '0up000000000001',
  Created: '2026-12-01 09:00:00',
  Modified: '2026-12-01 09:01:20',
  CreatedBy: '00A000000000001',
  Status: 'complete',
  Name: 'launch day final.mp4',
  MimeType: 'video/mp4',
  TotalSize: 17839845,
  Downloaded: 17839845,
  Source: 'https://cdn.example.com/videos/launch%20day+final.mp4',
  LastError: null,
  Attempts: 0,
  MediaId: '026000000000001',
} satisfies Upload;

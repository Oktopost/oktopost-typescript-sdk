import type { Upload } from '../../../src/types/publishing.js';

// An upload, as every /upload answer sends it. Source is the URL as the upload was created with it.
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

import type { MediaItem } from '../../../src/types/publishing.js';

// A media item as every /media answer sends it: Media::getData() for one (MediaController.php:78,
// 113, 160) and the table's rows for a page (QueryMedia.php:144-152), both every Media column:
// BaseObject's Id, Created and Modified (BaseObject.php:55-57), then Media::_initData
// (Objects/Media.php:167-194).
export const mediaItem = {
  Id: '026000000000001',
  Created: '2026-11-01 09:00:00',
  Modified: '2026-11-01 09:00:00',
  AccountId: '001000000000001',
  Status: 'valid',
  FolderId: '035000000000001',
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
} satisfies MediaItem;

import type { Post } from '../../../src/types/publishing.js';

export const profiles = ['003000000000001', '003000000000002'];

// The Post columns: BaseObject's Id, Created and Modified (BaseObject.php:55-57) and Post::_initData
// (Post.php:150-185), as GET /post selects them (p.*, QueryPosts.php:41-44) and Post::getData sends
// them. Playlists is the stored JSON column, null when empty.
export const postColumns = {
  Id: '004000000000001',
  Created: '2026-12-01 09:00:00',
  Modified: '2026-12-01 09:00:00',
  Status: 'complete',
  AccountId: '001000000000001',
  CreatedBy: '00A000000000001',
  ModifiedBy: '00A000000000001',
  Source: 'API',
  ContentSource: '',
  Queued: 0,
  CampaignId: '002000000000001',
  BoardId: null,
  MessageId: '005000000000001',
  MessageChildId: '',
  MessageStatus: 'default',
  Network: 'LinkedIn',
  StartDateTime: '2026-12-01 10:00:00',
  Groups: '',
  GroupsCount: 0,
  TotalCount: 2,
  TargetGeo: '',
  UpdateStatus: 0,
  Flag: '',
  Clicks: 4,
  Converts: 0,
  ApproveStatus: 'approved',
  Comments: 1,
  NewComments: 0,
  Likes: 7,
  Utm: '',
  Playlists: null,
  SourceApplication: null,
  StoryId: null,
  ShareToInstagramFeed: null,
  ShareAsInstagramStory: null,
} satisfies Omit<Post, 'Credentials'>;

// A row of GET /post: the columns, and the profile ids GROUP_CONCAT joins with a comma
// (QueryPosts.php:41-44).
export const postRow = { ...postColumns, Credentials: profiles.join(',') };

// Post::getData, which every other posts answer sends (Post.php:560-566): the profile ids joined
// with a pipe, Playlists through getPlaylists() and the ids of the post's messages.
export const postData = {
  ...postColumns,
  Credentials: profiles.join('|'),
  MessageIds: [postColumns.MessageId],
};

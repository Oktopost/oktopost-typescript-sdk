import type { Post } from '../../../src/types/publishing.js';

export const profiles = ['003000000000001', '003000000000002'];

// The fields that a row of GET /post and a post in any other answer have in common.
export const postFields = {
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

// A row of GET /post, which joins the profile ids with a comma.
export const postRow = { ...postFields, Credentials: profiles.join(',') };

// A post in any other answer, which joins the profile ids with a pipe and has the ids of the post's
// messages.
export const postData = {
  ...postFields,
  Credentials: profiles.join('|'),
  MessageIds: [postFields.MessageId],
};

import { id } from '../../helpers/id.js';

const author = { Id: '00A000000000001', Name: 'Ann Lee', Email: 'ann@example.com' };

/** A row of GET /canned-response. */
export function cannedResponse(index: number) {
  return {
    ID: id('cnr', index),
    Created: '2026-11-02 08:15:00',
    Modified: '2026-11-02 08:15:00',
    Deleted: '3999-12-31 23:59:59',
    AccountID: '001000000000001',
    CreatedBy: author,
    ModifiedBy: null,
    EditDate: '2026-11-02 08:15:00',
    Visibility: 'shared',
    Name: `Welcome reply ${index}`,
    Content: 'Thanks for reaching out! We will get back to you shortly.',
  };
}

function profile(remoteId: string, type: string, name: string, username: string) {
  return {
    Id: `0sp${remoteId.slice(-12)}`,
    Created: '2026-01-05 12:00:00',
    Modified: '2026-12-07 10:00:00',
    Network: 'Twitter',
    RemoteId: remoteId,
    Type: type,
    State: 'active',
    Name: name,
    Username: username,
    Picture: `https://pbs.twimg.com/profile_images/${username}.jpg`,
    Url: `https://x.com/${username}`,
    IsVerified: false,
  };
}

/** An open, unassigned mention on X. */
export function conversation(index: number) {
  const itemId = id('eit', index);
  return {
    Id: itemId,
    Created: '2026-12-07 10:00:05',
    Modified: '2026-12-07 10:00:05',
    EventDate: '2026-12-07 09:58:00',
    InboxId: 'ein000000000001',
    Network: 'Twitter',
    Source: 'sdb',
    SourceId: `1865000000000${String(index).padStart(6, '0')}`,
    ItemType: 'Mention',
    CredentialId: '003000000000001',
    AnswerableCredentialId: '003000000000001',
    AssigneeId: null,
    OrderValue: '2026-12-07 09:58:00',
    Status: 'open',
    IsManuallyCreated: false,
    IsAdvocateInvolved: false,
    Assignment: null,
    Data: {
      Id: id('eim', index),
      Created: '2026-12-07 10:00:05',
      Modified: '2026-12-07 10:00:05',
      ItemId: itemId,
      MyProfileId: '0sp000000000001',
      RemoteUserProfileId: '0sp000000000002',
      MyProfile: profile('1000000000000000001', 'page', 'Oktopost', 'oktopost'),
      RemoteUserProfile: profile('1000000000000000002', 'person', 'Jane Doe', 'janedoe'),
      Content: {
        Version: 'e1',
        Status: { Text: '@oktopost thanks for the webinar recording!', Media: [] },
        Reply: null,
        ReplyId: '',
        ReplyDate: '',
      },
      SubjectDate: '2026-12-07 09:58:00',
      SubjectRemoteId: `1865000000000${String(index).padStart(6, '0')}`,
      Mentions: [],
    },
    LastNote: null,
    IsSeen: false,
    Tags: [],
    Permalink: null,
    ItemAuthor: '1000000000000000002',
    Language: 'en',
  };
}

/** A row of GET /conversation-tag, which has no InboxId. */
export function conversationTag(index: number) {
  return {
    Id: id('etg', index),
    Created: '2026-11-02 08:15:00',
    Modified: '2026-11-02 08:15:00',
    Value: `Tag ${index}`,
  };
}

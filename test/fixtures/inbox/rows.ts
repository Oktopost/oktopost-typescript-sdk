// The rows the inbox lists answer with, as the Oktopost-App origin/master code builds them.

export const id = (prefix: string, index: number) => `${prefix}${String(index).padStart(12, '0')}`;

const author = { Id: '00A000000000001', Name: 'Ann Lee', Email: 'ann@example.com' };

/**
 * A row of the CannedResponse table (squids/db/2024/05/01/CannedResponse/create.sql), as
 * CannedResponseQuery reads it with SELECT * and replaces CreatedBy, and ModifiedBy once set, with
 * the user's Id, Name and Email (CannedResponseQuery.php:37-70). Deleted is Common::END_OF_TIME
 * for every row the API returns (:99).
 */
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
  // engagement/src/Engagement/Profile.php:29-44.
  return {
    Id: `spr${remoteId.slice(-12)}`,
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

/**
 * An open, unassigned X mention as Mapper::getArrayFor maps an engagement Item
 * (engagement/src/Engagement/Item.php:51-79): its Data is an ItemMention (ItemData/AbstractItemData.php:16-29,
 * ItemData/ItemMention.php:23-34) whose Content is a MentionContent
 * (ItemData/Content/MentionContent.php:21-30, sdb/src/SDBView/Objects/MentionContent.php:19-25).
 */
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
      MyProfileId: 'spr000000000001',
      RemoteUserProfileId: 'spr000000000002',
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

/**
 * A row of GET /conversation-tag: the columns QueryConversationTags selects
 * (QueryConversationTags.php:16-21). Tag IDs are 15 characters starting with etg
 * (ConversationTagController.php:58).
 */
export function conversationTag(index: number) {
  return {
    Id: id('etg', index),
    Created: '2026-11-02 08:15:00',
    Modified: '2026-11-02 08:15:00',
    Value: `Tag ${index}`,
  };
}

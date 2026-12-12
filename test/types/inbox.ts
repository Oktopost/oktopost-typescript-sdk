// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// Each fixture is what the API sends, shaped from the PHP cited next to it, assigned to the SDK
// type: a field the type lacks, a required field the API leaves out, or a value outside a union
// fails the typecheck.
import { expectTypeOf } from 'vitest';
import type { Oktopost } from '../../src/client.js';
import type {
  CannedResponse,
  Conversation,
  ConversationAssignment,
  ConversationNote,
  ConversationTag,
  ConversationTagRef,
} from '../../src/types/inbox.js';

// engagement/src/Engagement/Tag.php:24-28, as TagDAO.php:217-227 loads a conversation's tags.
const tag: ConversationTagRef = {
  Id: 'etg000000000001',
  Created: '2026-11-01 09:00:00',
  Modified: '2026-11-01 09:00:00',
  InboxId: 'ein000000000001',
  Value: 'urgent',
};

// AuditTrail.php:29-35 with LogNote (Log/AbstractLog.php:23-25, Log/LogNote.php:23-26).
const note: ConversationNote = {
  Id: 'eat000000000001',
  Created: '2026-12-01 09:00:00',
  CreatedBy: '00A000000000001',
  IsVisible: true,
  ItemId: 'eit000000000001',
  ObjectType: 'Note',
  Data: {
    Id: 'ean000000000001',
    Created: '2026-12-01 09:00:00',
    Modified: '2026-12-01 09:00:00',
    AuditTrailId: 'eat000000000001',
    Message: 'Escalated to support',
    // NoteMentions.php:21-24, NoteMentionsIndices.php:21-24.
    AdditionalData: { Mentions: [{ id: '00A000000000002', indices: { start: 0, length: 4 } }] },
    IsDeleted: false,
  },
};

// Conversations
// Get and list send every Item field, and never ProfileName (engagement/src/Engagement/Item.php:54-77)
{
  const unassigned: Conversation = {
    Id: 'eit000000000001',
    Created: '2026-12-01 09:00:00',
    Modified: '2026-12-01 09:00:00',
    EventDate: '2026-12-01 08:59:00',
    InboxId: 'ein000000000001',
    Status: 'open',
    Network: 'LinkedIn',
    Source: 'sdb',
    SourceId: 'urn:li:comment:1',
    ItemType: 'Post',
    CredentialId: '003000000000001',
    AnswerableCredentialId: null,
    AssigneeId: null,
    OrderValue: '2026-12-01 08:59:00',
    IsManuallyCreated: false,
    IsAdvocateInvolved: false,
    Assignment: null,
    Data: null,
    LastNote: null,
    IsSeen: false,
    Tags: [],
    Permalink: null,
    ItemAuthor: null,
    Language: null,
  };
  // E/Assignment.php:25-30; get can return a deleted item (ItemDAO::getItem has no status filter).
  const assigned: Conversation = {
    ...unassigned,
    Status: 'deleted',
    AssigneeId: '00A000000000002',
    Assignment: {
      Id: 'est000000000001',
      Created: '2026-12-01 09:00:00',
      Modified: '2026-12-01 09:00:00',
      ItemId: 'eit000000000001',
      AssigneeId: '00A000000000002',
      IsSeen: true,
    },
    LastNote: note,
    Tags: [tag],
  };

  expectTypeOf<Conversation>().not.toHaveProperty('ProfileName');
  expectTypeOf<ConversationTagRef>().not.toHaveProperty('Name');
  // Item.php always sends Tags, [] when there are none.
  const tags: ConversationTagRef[] = unassigned.Tags;
  void [unassigned, assigned, tags];
}

// Assign answers the assigned ids (engagement/src/Engagement/AssignResult.php:20-23)
{
  const assignment: ConversationAssignment = {
    Ids: ['eit000000000001'],
    AssigneeId: '00A000000000002',
  };

  expectTypeOf<ConversationAssignment>().not.toHaveProperty('ItemId');
  void assignment;
}

// AddNote answers the note and updateTags the full tags (ConversationNoteController.php:59, ConversationItemTagController.php:43-45)
{
  expectTypeOf<
    Oktopost['inbox']['conversations']['addNote']
  >().returns.resolves.toEqualTypeOf<ConversationNote>();
  expectTypeOf<Oktopost['inbox']['conversations']['updateTags']>().returns.resolves.toEqualTypeOf<
    ConversationTagRef[]
  >();
}

// Conversation tags
// A list row has no InboxId; get adds it (QueryConversationTags.php:16-21, TagDAO.php:34-38)
{
  const row: ConversationTag = {
    Id: tag.Id,
    Created: tag.Created,
    Modified: tag.Modified,
    Value: tag.Value,
  };
  const fetched: ConversationTag = { ...row, InboxId: tag.InboxId };

  void [row, fetched];
}

// Canned responses
// A row is every CannedResponse column with the authors joined (CannedResponseQuery.php:49-70,93-117)
{
  const neverEdited: CannedResponse = {
    ID: 'cnr000000000001',
    AccountID: '001000000000001',
    Name: 'Thanks',
    Content: 'Thanks for reaching out!',
    Visibility: 'shared',
    Created: '2026-11-01 09:00:00',
    Modified: '2026-11-01 09:00:00',
    EditDate: '2026-11-01 09:00:00',
    Deleted: '9999-12-31 23:59:59',
    CreatedBy: { Id: '00A000000000001', Name: 'Ann Lee', Email: 'ann@example.com' },
    ModifiedBy: null,
  };
  const edited: CannedResponse = { ...neverEdited, ModifiedBy: neverEdited.CreatedBy };
  // The authors' users are never missing: the foreign keys cascade on delete
  // (squids/db/2024/05/01/CannedResponse/create.sql), and a missing one would be a TypeError in
  // getUserData(?User) (CannedResponseQuery.php:37,64,68), not [].
  const name: string = neverEdited.CreatedBy.Name;

  void [edited, name];
}

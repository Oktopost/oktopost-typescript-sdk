// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// Each fixture is what the API sends, assigned to the SDK type: a field the type lacks, a required
// field the API leaves out, or a value outside a union fails the typecheck.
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

const tag: ConversationTagRef = {
  Id: 'etg000000000001',
  Created: '2026-11-01 09:00:00',
  Modified: '2026-11-01 09:00:00',
  InboxId: 'ein000000000001',
  Value: 'urgent',
};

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
    AdditionalData: { Mentions: [{ id: '00A000000000002', indices: { start: 0, length: 4 } }] },
    IsDeleted: false,
  },
};

// Conversations
// Get and list send the same fields, and never ProfileName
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
  // Get can return a deleted conversation.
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
  // Tags is always there, [] when there are none.
  const tags: ConversationTagRef[] = unassigned.Tags;
  void [unassigned, assigned, tags];
}

// Assign answers the assigned ids
{
  const assignment: ConversationAssignment = {
    Ids: ['eit000000000001'],
    AssigneeId: '00A000000000002',
  };

  expectTypeOf<ConversationAssignment>().not.toHaveProperty('ItemId');
  void assignment;
}

// AddNote answers the note and updateTags the full tags
{
  expectTypeOf<
    Oktopost['inbox']['conversations']['addNote']
  >().returns.resolves.toEqualTypeOf<ConversationNote>();
  expectTypeOf<Oktopost['inbox']['conversations']['updateTags']>().returns.resolves.toEqualTypeOf<
    ConversationTagRef[]
  >();
}

// Conversation tags
// A list row has no InboxId; get adds it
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
// ModifiedBy is null until the first edit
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
  // CreatedBy is always there.
  const name: string = neverEdited.CreatedBy.Name;

  void [edited, name];
}

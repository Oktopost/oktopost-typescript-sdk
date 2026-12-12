import { describe, it, expect, expectTypeOf } from 'vitest';
import type { Oktopost } from '../../../src/client.js';
import { createFakeApi } from '../../helpers/fake-api.js';

// Every success body starts with Result: true (JsonResponse::response, JsonResponse.php:144-147;
// ::query, :247-253); a failure rejects in the transport, so no method resolves to Result.
const API = 'https://api.oktopost.com/v2';

// WorkflowStepsMapper::map (WorkflowStepsMapper.php:40-50).
const step = {
  Id: 'cws000000000001',
  Created: '2026-11-01 09:00:00',
  WorkflowId: 'cwf000000000001',
  Name: 'Legal',
  MustBeApprovedByEveryone: false,
  Approvers: [
    {
      Id: '00A000000000001',
      Created: '2026-11-01 09:00:00',
      Name: 'Ann Lee',
      Email: 'ann@example.com',
    },
  ],
};

// WorkflowMapper::map (WorkflowMapper.php:11-26) adds Steps only for withSteps.
const workflow = {
  Id: 'cwf000000000001',
  Created: '2026-11-01 09:00:00',
  Name: 'Compliance',
  Status: 'active',
};

describe('get resolves to the entity the API sends at the top level, without Result', () => {
  it('approvals.workflows.get', async () => {
    // WorkflowController::getAction answers response(WorkflowMapper::map()) (WorkflowController.php:28-44).
    const api = createFakeApi([{ Result: true, ...workflow, Steps: [step] }]);

    const result = await api.client.approvals.workflows.get(workflow.Id, { withSteps: 1 });

    expect(result).toStrictEqual({ ...workflow, Steps: [step] });
  });

  it('approvals.workflowSteps.get', async () => {
    // WorkflowStepController::getAction (WorkflowStepController.php:43-63).
    const api = createFakeApi([{ Result: true, ...step }]);

    const result = await api.client.approvals.workflowSteps.get(step.Id);

    expect(result).toStrictEqual(step);
  });

  it('me', async () => {
    // MeController::indexAction (MeController.php:7-18).
    const me = {
      User: {
        Id: '00A000000000001',
        Name: 'Ann Lee',
        Email: 'ann@example.com',
        LastLogin: '2026-12-01 09:30:00',
      },
      Account: { Id: '001000000000001', Name: 'Example Inc' },
    };
    const api = createFakeApi([{ Result: true, ...me }]);

    const result = await api.client.me();

    expect(result).toStrictEqual(me);
  });
});

describe('lists resolve to a Page: Items and Total, with the fields the list adds', () => {
  it('events.webhooks.list', async () => {
    // WebhookController::indexByUrl answers Items and Total (WebhookController.php:167-191).
    const item = {
      Id: '0WA000000000001',
      Name: 'R&amp;D',
      Description: '',
      Event: 'postCreated',
      Url: 'https://example.com/hook',
      LastExecutionDate: '-',
      IsEnabled: 1,
      Secret: 'YWM3ZjZmOGRhMDBiMjUyOGEwNzhmNWZiODc5MjIxOTIxZmIxMTc0NmIyYzc0Yj',
      Created: '2026-12-01 10:00:00',
      Modified: '2026-12-01 10:00:00',
    };
    const api = createFakeApi([{ Result: true, Items: [item], Total: 1 }]);

    const page = await api.client.events.webhooks.list({ url: item.Url });

    expect(page).toStrictEqual({ Items: [item], Total: 1 });
  });

  it('analytics.dashboards.list keeps TotalUnfiltered', async () => {
    // DashboardController::indexAction answers DashboardQuery::query() (DashboardController.php:24-43,
    // DashboardQuery.php:347-362).
    const item = {
      Id: 'dsh000000000001',
      Name: 'Weekly',
      Description: 'Weekly numbers',
      Visibility: 'shared',
      CreatedBy: '00A000000000001',
      Created: '2026-11-01 09:00:00',
      UserId: '00A000000000001',
      IsFavorite: false,
      CreatorName: 'Ann Lee',
    };
    const api = createFakeApi([{ Result: true, Items: [item], Total: 1, TotalUnfiltered: 4 }]);

    const page = await api.client.analytics.dashboards.list({ search: 'week' });

    expect(page).toStrictEqual({ Items: [item], Total: 1, TotalUnfiltered: 4 });
  });

  it('advocacy.stories.list keeps Count and Offset', async () => {
    // StoryController::indexAction answers StoryQuery::queryByPageNumber()
    // (StoryController.php:920-926, StoryQuery.php:343-363).
    const item = { ID: '0AS000000000001', Title: 'Spring launch', Status: 'approved' };
    const api = createFakeApi([{ Result: true, Count: 1, Offset: 0, Total: 21, Items: [item] }]);

    const page = await api.client.advocacy.stories.list({ _page: 2, _count: 20 });

    expect(page).toStrictEqual({ Count: 1, Offset: 0, Total: 21, Items: [item] });
    expectTypeOf(page.Count).toEqualTypeOf<number>();
    expectTypeOf(page.Offset).toEqualTypeOf<number>();
  });

  it('analytics.exports.list gives the Exports as Items', async () => {
    // BiExportController::indexAction answers Total and Exports (BiExportController.php:50-67), each
    // with its type, schedule and time range as display names (ExportResponseFormatter.php:231-242).
    const item = {
      Id: '032000000000001',
      DestinationType: 'S3_bucket',
      Destination: {
        Key: '',
        Secret: '',
        BucketName: 'reports',
        Path: '/weekly',
        Region: 'us-east-1',
      },
      Type: 'Posts',
      Frequency: 'Every Monday at 09:00 AM',
      TimeRange: 'Last 7 Days',
      Status: 'active',
    };
    const api = createFakeApi([{ Result: true, Total: 1, Exports: [item] }]);

    const page = await api.client.analytics.exports.list();

    expect(page).toStrictEqual({ Items: [item], Total: 1 });
  });

  it('inbox.conversations.list gives the Conversations page', async () => {
    // ConversationController::indexAction nests the page under Conversations
    // (ConversationController.php:166-174).
    const item = { Id: '0IT000000000001', Status: 'open', ItemType: 'Post' };
    const api = createFakeApi([{ Result: true, Conversations: { Total: 42, Items: [item] } }]);

    const page = await api.client.inbox.conversations.list({ status: 'open' });

    expect(page).toStrictEqual({ Items: [item], Total: 42 });
  });

  const webhooks = (client: Oktopost) => client.events.webhooks.list();
  const conversations = (client: Oktopost) => client.inbox.conversations.list();
  const exports = (client: Oktopost) => client.analytics.exports.list();
  const customEvents = (client: Oktopost) => client.publishing.calendar.customEvents.list();
  it.each([
    { list: webhooks, sent: { Items: [] }, problem: "GET /webhook (status 200) has no 'Total'" },
    {
      list: webhooks,
      sent: { Items: {}, Total: 0 },
      problem: "GET /webhook (status 200) has no list in 'Items'",
    },
    {
      list: conversations,
      sent: { Conversations: { Items: [] } },
      problem: "GET /conversation (status 200) has no 'Total'",
    },
    { list: exports, sent: { Exports: [] }, problem: "GET /bi-export (status 200) has no 'Total'" },
    {
      list: customEvents,
      sent: { Items: [] },
      problem: "GET /calendar/custom-events (status 200) has no 'Total'",
    },
  ])('rejects a page when the response from $problem', async ({ list, sent, problem }) => {
    const api = createFakeApi([{ Result: true, ...sent }]);

    await expect(list(api.client)).rejects.toMatchObject({
      name: 'OktopostError',
      message: `The response from ${problem}`,
    });
  });
});

describe('lists the API sends without a Total resolve to the array', () => {
  it('account.teamEntities.list', async () => {
    // TeamEntityController::getAction answers Items alone (TeamEntityController.php:118-140).
    const team = {
      Id: '025000000000001',
      Created: '2026-11-01 09:00:00',
      Modified: '2026-11-02 09:00:00',
      Name: 'EMEA',
    };
    const api = createFakeApi([{ Result: true, Items: [team] }]);

    const teams = await api.client.account.teamEntities.list('002000000000001');

    expect(teams).toStrictEqual([team]);
  });

  it('approvals.workflows.list', async () => {
    // WorkflowController::indexAction (WorkflowController.php:18-26).
    const api = createFakeApi([{ Result: true, Items: [workflow] }]);

    const workflows = await api.client.approvals.workflows.list();

    expect(workflows).toStrictEqual([workflow]);
  });

  it('approvals.workflowSteps.list', async () => {
    // WorkflowStepController::indexAction (WorkflowStepController.php:18-41).
    const api = createFakeApi([{ Result: true, Items: [step] }]);

    const steps = await api.client.approvals.workflowSteps.list({ workflowId: workflow.Id });

    expect(steps).toStrictEqual([step]);
  });
});

describe('deletes and actions the API answers with Result alone resolve to undefined', () => {
  it('account.teamEntities.create', async () => {
    // A POST to /team-entity/:id reaches TeamEntityController::putAction, which answers success()
    // (TeamEntityController.php:142-153).
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.account.teamEntities.create('002000000000001', {
      teamIds: '025000000000001',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/team-entity/002000000000001`,
        body: 'teamIds=025000000000001',
      },
    ]);
    expect(result).toBeUndefined();
  });

  it('advocacy.boardMessages.delete', async () => {
    // BoardMessageController::deleteAction (BoardMessageController.php:82-94).
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.advocacy.boardMessages.delete({
      boardId: 'BRD000000000001',
      messageId: '005000000000001',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'DELETE',
        url: `${API}/board-message?boardId=BRD000000000001&messageId=005000000000001`,
      },
    ]);
    expect(result).toBeUndefined();
  });

  it('advocacy.boardMessages.create', async () => {
    // BoardMessageController::postAction (BoardMessageController.php:42-80).
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.advocacy.boardMessages.create({
      boardId: 'BRD000000000001',
      messageId: '005000000000001',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/board-message`,
        body: 'boardId=BRD000000000001&messageId=005000000000001',
      },
    ]);
    expect(result).toBeUndefined();
  });

  it('publishing.campaigns.delete', async () => {
    // CampaignController::deleteAction (CampaignController.php:135-145).
    const api = createFakeApi([{ Result: true }]);

    await expect(
      api.client.publishing.campaigns.delete('002000000000001'),
    ).resolves.toBeUndefined();
  });
});

describe('actions the API answers with data resolve to that data, without Result', () => {
  it('account.socialProfiles.delete resolves to the profile as the API left it', async () => {
    // CredentialController::deleteAction answers the mapped credential (CredentialController.php:131-145)
    // after Credential::setDeleteFlags turned native posts off (Credential.php:144-176).
    const credential = {
      Id: '003000000000001',
      Created: '2024-03-04 10:15:00',
      Name: 'Oktopost',
      DisplayName: 'Oktopost EMEA',
      Status: 'deleted',
      Network: 'LinkedIn',
      ImageLink: 'https://media.licdn.com/dms/image/oktopost.png',
      NetworkUsername: 'oktopost',
      NetworkAccountId: '2414183',
      NativePostsEnabled: 0,
    };
    const api = createFakeApi([{ Result: true, Credential: credential }]);

    const result = await api.client.account.socialProfiles.delete(credential.Id);

    expect(result).toStrictEqual(credential);
  });

  // AdvocateController::mapUsersMinimumData (AdvocateController.php:197-211).
  const invited = { Id: '00A000000000002', Name: 'Jane Roe', Email: 'jane@example.com' };

  it('advocacy.advocates.invite resolves to the invited Users', async () => {
    // AdvocateController::postAction answers Users alone (AdvocateController.php:917).
    const api = createFakeApi([{ Result: true, Users: [invited] }]);

    const result = await api.client.advocacy.advocates.invite({
      boardId: 'BRD000000000001',
      email: invited.Email,
      firstName: 'Jane',
      lastName: 'Roe',
    });

    expect(result).toStrictEqual({ Users: [invited] });
  });

  it('advocacy.advocates.bulkInvite resolves to Users and Errors, which is empty when none was refused', async () => {
    // AdvocateController::respondBulkResult adds Errors only for refused entries
    // (AdvocateController.php:353-366), each as the parser read it (:310-325) with the board's
    // default role (AdvocateInviteParser.php:244-247, BoardConfig.php:75).
    const refused = {
      Id: 2,
      Data: { email: 'bad-email', name: 'Bad Email', customFields: [], role: 'contributor' },
      ErrorField: 'email',
      ErrorMessage: 'Invalid email address',
    };
    const api = createFakeApi([
      { Result: true, Users: [invited] },
      { Result: true, Users: [invited], Errors: [refused] },
    ]);
    const boardId = 'BRD000000000001';
    const jane = { email: invited.Email, firstName: 'Jane', lastName: 'Roe' };
    const bad = { email: 'bad-email', firstName: 'Bad', lastName: 'Email' };

    const allInvited = await api.client.advocacy.advocates.bulkInvite({ boardId, users: [jane] });
    const oneRefused = await api.client.advocacy.advocates.bulkInvite({
      boardId,
      users: [jane, bad],
    });

    expect(allInvited).toStrictEqual({ Users: [invited], Errors: [] });
    expect(oneRefused).toStrictEqual({ Users: [invited], Errors: [refused] });
  });
});

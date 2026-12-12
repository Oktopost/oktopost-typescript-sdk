import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

// NotificationController::getAllNotifications (NotificationController.php:78-102): the user's
// email settings, the workflow ones, and the Inbox ones on an account with Inbox.
const settings = {
  EmailDaily: true,
  EmailWeekly: false,
  EmailCampaignComplete: true,
  EmailPostFailed: true,
  EmailFirstCommentPublishingFailed: true,
  EmailNoteMention: true,
  EmailSocialListeningWeekly: false,
  EmailApprovalStepItemAdded: true,
  EmailApprovalItemRejected: true,
  EmailApprovalItemApproved: false,
  EmailApprovalItemRemoved: false,
  EmailApprovalItemDeleted: false,
  EmailPostExpired: true,
  EmailExpiredPostRemoved: false,
  EmailPostExpirationReminder: true,
  EmailStepApproversListChanged: false,
  EmailOnNewAssignment: true,
  EmailOnAssignmentUpdated: true,
  EmailOnNoteAdded: false,
  EmailOnNoteMention: true,
  EmailOnStatusChange: false,
  SendDailyEmailReport: false,
};

describe('account.notifications at the fetch boundary', () => {
  it('get sends GET /notification and resolves to the settings in Items', async () => {
    // NotificationController.php:162-165.
    const api = createFakeApi([{ Result: true, Items: settings }]);

    const result = await api.client.account.notifications.get();

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/notification`, body: undefined },
    ]);
    expect(result).toStrictEqual(settings);
  });

  it('update posts each setting as 0 or 1 and resolves to the settings the API then holds', async () => {
    // NotificationController.php:167-185 reads each key as text and casts it with (bool).
    const updated = { ...settings, EmailDaily: false, EmailWeekly: true };
    const api = createFakeApi([{ Result: true, Items: updated }]);

    const result = await api.client.account.notifications.update({ EmailDaily: 0, EmailWeekly: 1 });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/notification`, body: 'EmailDaily=0&EmailWeekly=1' },
    ]);
    expect(result).toStrictEqual(updated);
  });

  it('update takes the settings as get returned them and sends each as 1 or 0', async () => {
    const api = createFakeApi([
      { Result: true, Items: settings },
      { Result: true, Items: settings },
    ]);
    const { notifications } = api.client.account;

    await notifications.update(await notifications.get());

    expect([...new URLSearchParams(api.requests[1].body)]).toEqual(
      Object.entries(settings).map(([name, on]) => [name, on ? '1' : '0']),
    );
  });
});

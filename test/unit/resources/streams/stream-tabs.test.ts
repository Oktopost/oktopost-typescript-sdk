import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

// StreamTabController.php:53-59 answers json('StreamTab', [Id, Name, Status, Created]); a new
// Monitorlist starts active (library/Oktopost/Objects/Monitorlist.php:31).
const tab = {
  Id: '018000000000001',
  Name: 'Campaign news',
  Status: 'active',
  Created: '2026-12-01 09:00:00',
};

describe('streams.tabs', () => {
  it('get reads the tab and resolves to the StreamTab', async () => {
    const api = createFakeApi([{ Result: true, StreamTab: tab }]);

    const result = await api.client.streams.tabs.get(tab.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/stream-tab/${tab.Id}`, body: undefined },
    ]);
    expect(result).toStrictEqual(tab);
  });

  it('list sends the order and resolves to the page of tabs', async () => {
    // StreamTabController::indexAction answers JsonResponse::query() over QueryStreamTabs, whose rows
    // are the same four columns (StreamTabController.php:40-46, QueryStreamTabs.php:19-24).
    const tabs = [tab, { ...tab, Id: '018000000000002', Name: 'Competitors' }];
    const api = createFakeApi([{ Result: true, Items: tabs, Total: 2 }]);

    const page = await api.client.streams.tabs.list({ _order: 'created,0' });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/stream-tab?_order=created%2C0`, body: undefined },
    ]);
    expect(page).toStrictEqual({ Items: tabs, Total: 2 });
  });

  it('create posts the name and resolves to the StreamTab', async () => {
    // StreamTabController::postAction reads name (StreamTabController.php:62-85).
    const api = createFakeApi([{ Result: true, StreamTab: tab }]);

    const result = await api.client.streams.tabs.create({ name: 'Campaign news' });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/stream-tab`, body: 'name=Campaign+news' },
    ]);
    expect(result).toStrictEqual(tab);
  });

  it('update posts the name to the tab and resolves to the StreamTab', async () => {
    // A POST to /stream-tab/:id reaches StreamTabController::putAction, which reads name and answers
    // the renamed tab (StreamTabController.php:87-102).
    const renamed = { ...tab, Name: 'Launches' };
    const api = createFakeApi([{ Result: true, StreamTab: renamed }]);

    const result = await api.client.streams.tabs.update(tab.Id, { name: 'Launches' });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/stream-tab/${tab.Id}`, body: 'name=Launches' },
    ]);
    expect(result).toStrictEqual(renamed);
  });
});

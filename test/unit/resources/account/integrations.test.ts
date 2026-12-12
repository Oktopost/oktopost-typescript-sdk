import { OktopostApiError, OktopostArgumentError } from '../../../../src/http/errors.js';
import { createFakeApi, form } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';
const ID = '014000000000001';

const integration = {
  Id: ID,
  Created: '2026-06-01 08:00:00',
  Modified: '2026-06-02 08:00:00',
  RemoteId: null,
  Type: 'cd',
  Version: 1,
  Status: 'valid',
  State: 'enabled',
  AccountId: '001000000000001',
  FilterCondition: null,
  Alias: null,
  CnameId: '0CN000000000001',
  SettingsData: {
    TrackSocialClicks: true,
    TrackDocumentViews: false,
    AccountKey: 'ck-123',
    Environment: 'produs',
  },
};

describe('account.integrations at the fetch boundary', () => {
  it('list sends the type filter and returns the rows', async () => {
    // A row has no Name, Alias or RemoteId.
    const row = {
      Id: ID,
      Created: '2026-06-01 08:00:00',
      Modified: '2026-06-02 08:00:00',
      Status: 'valid',
      State: 'enabled',
      AccountId: '001000000000001',
      Type: 'cd',
      Version: 1,
      CnameId: '0CN000000000001',
      SettingsData: integration.SettingsData,
    };
    const api = createFakeApi([{ Result: true, Items: [row], Total: 1 }]);

    const page = await api.client.account.integrations.list({ type: 'cd' });

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}/integration?type=cd` }]);
    expect(page).toEqual({ Items: [row], Total: 1 });
  });

  it('get asks for the assets and returns the integration', async () => {
    // Assets comes only on an account that limits integrations to chosen profiles and boards.
    const withAssets = {
      ...integration,
      Assets: {
        Credentials: [
          {
            Id: '003000000000001',
            Name: 'Oktopost',
            DisplayName: 'Oktopost',
            Status: 'valid',
            Network: 'LinkedIn',
          },
        ],
        Boards: [{ Id: 'BRD000000000001', Name: 'Employees' }],
      },
    };
    const api = createFakeApi([{ Result: true, Integration: withAssets }]);

    const result = await api.client.account.integrations.get(ID, { withAssets: 1 });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/integration/${ID}?withAssets=1` },
    ]);
    expect(result).toEqual(withAssets);
  });

  it('create sends the type, the CNAME and each setting as its own parameter', async () => {
    const api = createFakeApi([{ Result: true, Integration: integration }]);

    const result = await api.client.account.integrations.create({
      type: 'cd',
      cnameId: '0CN000000000001',
      settings: {
        accountKey: 'ck-123',
        trackSocialClicks: 1,
        trackDocumentViews: false,
        type: 'ga',
      },
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/integration` }]);
    expect(form(api.requests[0]!.body)).toEqual({
      accountKey: 'ck-123',
      trackSocialClicks: '1',
      trackDocumentViews: '0',
      type: 'cd',
      cnameId: '0CN000000000001',
    });
    expect(result).toEqual(integration);
  });

  it('create sends a list setting in bracket form, which the API reads as a list', async () => {
    const api = createFakeApi([{ Result: true, Integration: integration }]);

    await api.client.account.integrations.create({
      type: 'salesforce',
      cnameId: '0CN000000000001',
      settings: {
        socialSignalBannedEmails: ['ada@example.com', 'alan@example.com'],
        leadSyncFields: [
          { FieldName: 'Email', FieldLabel: 'Email', Type: 'string', Template: '%email%' },
        ],
      },
    });

    expect([...new URLSearchParams(api.requests[0]!.body)]).toEqual([
      ['socialSignalBannedEmails[]', 'ada@example.com'],
      ['socialSignalBannedEmails[]', 'alan@example.com'],
      ['leadSyncFields[0][FieldName]', 'Email'],
      ['leadSyncFields[0][FieldLabel]', 'Email'],
      ['leadSyncFields[0][Type]', 'string'],
      ['leadSyncFields[0][Template]', '%email%'],
      ['type', 'salesforce'],
      ['cnameId', '0CN000000000001'],
    ]);
  });

  it('update posts the state and settings, and no setting overrides the state', async () => {
    const disabled = { ...integration, State: 'disabled' };
    const api = createFakeApi([{ Result: true, Integration: disabled }]);

    const result = await api.client.account.integrations.update(ID, {
      state: 'disabled',
      settings: { environment: 'prodeu', state: 'enabled' },
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/integration/${ID}` }]);
    expect(form(api.requests[0]!.body)).toEqual({ environment: 'prodeu', state: 'disabled' });
    expect(result).toEqual(disabled);
  });

  it.each([
    ['a Promise', Promise.resolve({ accountKey: 'ck-123' }), 'an instance of Promise'],
    ['a Map', new Map([['accountKey', 'ck-123']]), 'an instance of Map'],
    ['a list', ['ck-123'], 'an array'],
    ['JSON text, which is not quoted', '{"accountKey":"ck-123"}', 'a string'],
  ])('create and update refuse settings that are %s', async (_, value, shown) => {
    const api = createFakeApi([]);
    const { integrations } = api.client.account;
    const settings = value as object;

    const created = await integrations
      .create({ type: 'cd', cnameId: '0CN000000000001', settings })
      .catch((e: unknown) => e);
    const updated = await integrations
      .update(ID, { state: 'enabled', settings })
      .catch((e: unknown) => e);

    expect(created).toBeInstanceOf(OktopostArgumentError);
    expect(created).toMatchObject({
      message: `Cannot send params.settings of POST /integration, which is ${shown}: pass a plain object`,
    });
    expect(updated).toBeInstanceOf(OktopostArgumentError);
    expect(updated).toMatchObject({
      message: `Cannot send params.settings of POST /integration/${ID}, which is ${shown}: pass a plain object`,
    });
    expect(api.requests).toEqual([]);
  });

  it('update takes settings without a prototype, and null as none', async () => {
    const answer = { Result: true, Integration: integration };
    const api = createFakeApi([answer, answer]);
    const { integrations } = api.client.account;
    const bare = Object.assign(Object.create(null) as object, { accountKey: 'ck-123' });

    await integrations.update(ID, { settings: bare });
    await integrations.update(ID, { state: 'enabled', settings: null as never });

    expect(api.requests.map(({ body }) => form(body))).toEqual([
      { accountKey: 'ck-123' },
      { state: 'enabled' },
    ]);
  });

  it('get, create and update return an empty AuthData as a map', async () => {
    // The API sends an empty map as a list.
    const answer = { Result: true, Integration: { ...integration, AuthData: [] } };
    const api = createFakeApi([answer, answer, answer]);
    const { integrations } = api.client.account;

    const results = [
      await integrations.get(ID),
      await integrations.create({ type: 'cd', cnameId: '0CN000000000001' }),
      await integrations.update(ID, { state: 'enabled' }),
    ];

    expect(results).toEqual(results.map(() => ({ ...integration, AuthData: {} })));
  });

  it('delete sends DELETE /integration/:id', async () => {
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.account.integrations.delete(ID);

    expect(api.requests).toMatchObject([{ method: 'DELETE', url: `${API}/integration/${ID}` }]);
    expect(result).toBeUndefined();
  });
});

describe('account.integrations.executeAction at the fetch boundary', () => {
  it('posts the payload as JSON text and returns what the action returned', async () => {
    const api = createFakeApi([{ Result: true, IntegrationAction: { id: '00Q000000000001AAA' } }]);

    const result = await api.client.account.integrations.executeAction(ID, 'lead.create', {
      data: { LastName: 'Lovelace', Company: 'Analytical Engines' },
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/integration-action` }]);
    expect(form(api.requests[0]!.body)).toEqual({
      id: ID,
      actionName: 'lead.create',
      payload: '{"data":{"LastName":"Lovelace","Company":"Analytical Engines"}}',
    });
    expect(result).toEqual({ id: '00Q000000000001AAA' });
  });

  it('sends a Date in the payload as its ISO text', async () => {
    const api = createFakeApi([{ Result: true, IntegrationAction: { id: '00Q000000000001AAA' } }]);

    await api.client.account.integrations.executeAction(ID, 'lead.create', {
      data: { LastName: 'Lovelace', ConvertedDate: new Date(Date.UTC(2026, 11, 8, 10)) },
    });

    expect(form(api.requests[0]!.body).payload).toBe(
      '{"data":{"LastName":"Lovelace","ConvertedDate":"2026-12-08T10:00:00.000Z"}}',
    );
  });

  it('sends {} without a payload and returns a list result as a list', async () => {
    const records = [{ Id: '500000000000001AAA', Subject: 'Login issue' }];
    const api = createFakeApi([{ Result: true, IntegrationAction: records }]);

    const result = await api.client.account.integrations.executeAction(ID, 'case.getAll');

    expect(form(api.requests[0]!.body)).toEqual({
      id: ID,
      actionName: 'case.getAll',
      payload: '{}',
    });
    expect(result).toEqual(records);
  });

  it('throws the API refusal of an action the integration does not support', async () => {
    const api = createFakeApi([
      Response.json(
        { Result: false, Errors: { API: { Error: "Action 'lead.merge' is not supported" } } },
        { status: 400 },
      ),
    ]);

    const error = await api.client.account.integrations
      .executeAction(ID, 'lead.merge', { id: '00Q000000000001AAA' })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OktopostApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      message: "Action 'lead.merge' is not supported",
    });
  });

  it('throws before sending a payload that has no JSON form, or an empty id', async () => {
    const api = createFakeApi([]);
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;

    const notJson = await api.client.account.integrations
      .executeAction(ID, 'lead.create', { data: cyclic })
      .catch((e: unknown) => e);
    const noId = await api.client.account.integrations
      .executeAction('', 'lead.create', { data: { LastName: 'Lovelace' } })
      .catch((e: unknown) => e);

    expect(notJson).toBeInstanceOf(OktopostArgumentError);
    expect(notJson).toMatchObject({
      message: expect.stringMatching(/^Cannot send payload of POST \/integration-action as JSON: /),
      cause: expect.any(TypeError),
    });
    expect(noId).toMatchObject({
      name: 'OktopostArgumentError',
      message:
        'Cannot send id of POST /integration-action: the value is an empty string: pass a non-empty string, a finite number or a bigint',
    });
    expect(api.requests).toEqual([]);
  });
});

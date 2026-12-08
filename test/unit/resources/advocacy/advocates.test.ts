import { describe, it, expect, expectTypeOf } from 'vitest';
import { AdvocatesResource } from '../../../../src/resources/advocacy/advocates.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import type {
  InviteAdvocateParams,
  NewInviteAdvocateParams,
  ReInviteAdvocateParams,
  InviteAdvocatesResponse,
  InvitedAdvocateUser,
  BulkInviteAdvocatesResponse,
  BulkInviteAdvocateError,
} from '../../../../src/types/advocacy.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('AdvocatesResource', () => {
  it('get calls GET /advocate/{id}', async () => {
    const http = createMockHttpClient();
    const advocates = new AdvocatesResource(http);
    const mockAdvocate = { Id: 'a1', Name: 'John' };
    (http.get as any).mockResolvedValue({ Result: true, Advocate: mockAdvocate });

    const result = await advocates.get('a1');

    expect(http.get).toHaveBeenCalledWith('/advocate/a1', undefined);
    expect(result).toEqual(mockAdvocate);
  });

  it('get passes boardId param', async () => {
    const http = createMockHttpClient();
    const advocates = new AdvocatesResource(http);
    (http.get as any).mockResolvedValue({ Result: true, Advocate: { Id: 'a1' } });

    await advocates.get('a1', { boardId: 'b1' });

    expect(http.get).toHaveBeenCalledWith('/advocate/a1', { boardId: 'b1' });
  });

  it('list calls GET /advocate', async () => {
    const http = createMockHttpClient();
    const advocates = new AdvocatesResource(http);
    const mockResponse = { Result: true, Items: [{ Id: 'a1' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await advocates.list({ email: 'test@example.com' });

    expect(http.get).toHaveBeenCalledWith('/advocate', { email: 'test@example.com' });
    expect(result).toEqual({ Items: [{ Id: 'a1' }], Total: 1 });
  });

  it('listAll yields all items', async () => {
    const http = createMockHttpClient();
    const advocates = new AdvocatesResource(http);
    (http.get as any).mockResolvedValueOnce({
      Result: true,
      Items: [{ Id: 'a1' }, { Id: 'a2' }],
      Total: 2,
    });

    const items = [];
    for await (const item of advocates.listAll()) {
      items.push(item);
    }

    expect(items).toHaveLength(2);
  });

  it('invite calls POST /advocate and returns invited Users', async () => {
    const http = createMockHttpClient();
    const advocates = new AdvocatesResource(http);
    const mockResponse = {
      Result: true,
      Users: [{ Id: 'a1', Name: 'John Doe', Email: 'john@example.com' }],
    };
    (http.post as any).mockResolvedValue(mockResponse);

    const params = { firstName: 'John', lastName: 'Doe', email: 'john@example.com', boardId: 'b1' };
    const result = await advocates.invite(params);

    expect(http.post).toHaveBeenCalledWith('/advocate', params);
    expect(result).toEqual({ Users: mockResponse.Users });
  });

  it('invite supports re-invite by userId', async () => {
    const http = createMockHttpClient();
    const advocates = new AdvocatesResource(http);
    (http.post as any).mockResolvedValue({ Result: true, Users: [] });

    const params = { userId: 'a1', boardId: 'b1', message: 'Reminder' };
    await advocates.invite(params);

    expect(http.post).toHaveBeenCalledWith('/advocate', params);
  });

  it('bulkInvite calls POST /advocate/bulk and returns Users and Errors', async () => {
    const http = createMockHttpClient();
    const advocates = new AdvocatesResource(http);
    const mockResponse = {
      Result: true,
      Users: [{ Id: 'a1', Name: 'Jimmy Mcgill', Email: 'saul@goodman.com' }],
      Errors: [
        {
          Id: 3,
          Data: { email: 'bad-email', firstName: 'Bad', lastName: 'Email' },
          ErrorField: 'email',
          ErrorMessage: 'Invalid email address',
        },
      ],
    };
    (http.post as any).mockResolvedValue(mockResponse);

    const params = {
      boardId: 'b1',
      message: 'Welcome',
      users: [
        { userId: 'a1' },
        { email: 'user@oktopost.com', firstName: 'User', lastName: 'Smith' },
        { email: 'bad-email', firstName: 'Bad', lastName: 'Email' },
      ],
    };
    const result = await advocates.bulkInvite(params);

    expect(http.post).toHaveBeenCalledWith('/advocate/bulk', params);
    expect(result).toEqual({ Users: mockResponse.Users, Errors: mockResponse.Errors });
  });

  it('delete calls DELETE /advocate/{id} with boardId query', async () => {
    const http = createMockHttpClient();
    const advocates = new AdvocatesResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await advocates.delete('a1', 'b1');

    expect(http.delete).toHaveBeenCalledWith('/advocate/a1', { boardId: 'b1' });
    expect(result).toBeUndefined();
  });
});

describe('InviteAdvocateParams (type-level)', () => {
  it('accepts a valid new invite and a valid re-invite', () => {
    const newInvite = {
      boardId: 'b1',
      email: 'a@b.com',
      firstName: 'A',
      lastName: 'B',
      customFields: { cf1: 'x' },
    };
    const reInvite = { boardId: 'b1', userId: 'u1', message: 'Reminder' };

    expectTypeOf(newInvite).toExtend<InviteAdvocateParams>();
    expectTypeOf(reInvite).toExtend<InviteAdvocateParams>();
    expectTypeOf<NewInviteAdvocateParams>().toExtend<InviteAdvocateParams>();
    expectTypeOf<ReInviteAdvocateParams>().toExtend<InviteAdvocateParams>();
  });

  it('rejects invalid invite payloads', () => {
    // @ts-expect-error - neither email nor userId provided
    const invalidNeither: InviteAdvocateParams = { boardId: 'b1' };
    void invalidNeither;

    // @ts-expect-error - email and userId are mutually exclusive
    const invalidBoth: InviteAdvocateParams = {
      boardId: 'b1',
      email: 'a@b.com',
      userId: 'u1',
    };
    void invalidBoth;

    // @ts-expect-error - a new invite requires firstName and lastName
    const invalidPartial: InviteAdvocateParams = { boardId: 'b1', email: 'a@b.com', firstName: 'A' };
    void invalidPartial;
  });

  it('types the invite results without the envelope', () => {
    expectTypeOf<InviteAdvocatesResponse>().toEqualTypeOf<{ Users: InvitedAdvocateUser[] }>();
    expectTypeOf<BulkInviteAdvocatesResponse>().toEqualTypeOf<{
      Users: InvitedAdvocateUser[];
      Errors: BulkInviteAdvocateError[];
    }>();
  });
});

const API = 'https://api.oktopost.com/v2';
const ADVOCATE = '00A000000000001';
const BOARD = 'brd000000000001';

function form(body: string | undefined): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(body));
}

// AdvocateController.php:110-115 without a board: AdvocateModule.php:88-103 (User.php:1144-1160,
// BoardModule.php:99-108).
const advocateOnAccount = {
  Id: ADVOCATE,
  Created: '2026-01-10 09:00:00',
  Modified: '2026-06-01 09:00:00',
  Status: 'valid',
  Name: 'Jane Smith',
  FirstName: 'Jane',
  LastName: 'Smith',
  Email: 'jane@example.com',
  PictureUrl: null,
  LastBoardLogin: '2026-06-01 08:00:00',
  Timezone: 'Europe/London',
  Profiles: [],
  Boards: [{ Id: BOARD, Name: 'Employees' }],
};

// With a board: AdvocateModule.php:105-113 and :434-446; AdvocateController.php:84-108 sends one
// CustomFields entry per board field, from CustomFieldEntityDAO.php:372-403 or with Options [] when
// unanswered.
const advocateOnBoard = {
  Id: ADVOCATE,
  Created: '2026-01-10 09:00:00',
  Modified: '2026-06-01 09:00:00',
  Status: 'valid',
  Name: 'Jane Smith',
  FirstName: 'Jane',
  LastName: 'Smith',
  Email: 'jane@example.com',
  PictureUrl: null,
  LastBoardLogin: '2026-06-01 08:00:00',
  Timezone: 'UTC',
  Profiles: [],
  Boards: [{ Id: BOARD, Name: 'Employees' }],
  // AdvocateTopicsModule.php:80-94.
  Topics: [{ Id: '0TO000000000001', Name: 'Product' }],
  LatestShares: [],
  // The ClickHouse ranks of a board without leaderboards: [] for a score with no data
  // (AdvocateModule.php:118-159).
  Leaderboard: { share: { Rank: 3, TotalRanks: 12, Metric: 7 }, click: [] },
  CustomFields: [
    {
      FieldId: '0CF000000000001',
      FieldName: 'Department',
      IsRequired: true,
      Options: [{ ID: '0CO000000000002', Value: 'Sales' }],
    },
    { FieldId: '0CF000000000002', FieldName: 'Region', IsRequired: false, Options: [] },
  ],
  Agent: null,
};

describe('advocacy.advocates at the fetch boundary', () => {
  it('get without a board returns the advocate with their boards', async () => {
    const api = createFakeApi([{ Result: true, Advocate: advocateOnAccount }]);

    const advocate = await api.client.advocacy.advocates.get(ADVOCATE);

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}/advocate/${ADVOCATE}` }]);
    expect(advocate).toEqual(advocateOnAccount);
    expect(advocate.Boards.map((board) => board.Id)).toEqual([BOARD]);
    expect(advocate).not.toHaveProperty('BoardIds');
  });

  it('get with a board adds the topics, ranks, custom fields and agent', async () => {
    const api = createFakeApi([{ Result: true, Advocate: advocateOnBoard }]);

    const advocate = await api.client.advocacy.advocates.get(ADVOCATE, { boardId: BOARD });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/advocate/${ADVOCATE}?boardId=${BOARD}` },
    ]);
    expect(advocate).toEqual(advocateOnBoard);
    expect(advocate.Topics?.map((topic) => topic.Name)).toEqual(['Product']);
  });

  it('update posts the role and custom field answers, as the docs example does', async () => {
    // AdvocateController.php:763-813: boardId, role and customFields from the form body.
    const api = createFakeApi([{ Result: true, Advocate: advocateOnBoard }]);

    const advocate = await api.client.advocacy.advocates.update(ADVOCATE, {
      boardId: BOARD,
      role: 'contributor',
      customFields: { '0CF000000000001': '0CO000000000002', '0CF000000000002': '' },
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/advocate/${ADVOCATE}` }]);
    expect(form(api.requests[0].body)).toEqual({
      boardId: BOARD,
      role: 'contributor',
      'customFields[0CF000000000001]': '0CO000000000002',
      'customFields[0CF000000000002]': '',
    });
    expect(advocate).toEqual(advocateOnBoard);
  });

  it('update with only custom fields sends no role', async () => {
    const api = createFakeApi([{ Result: true, Advocate: advocateOnBoard }]);

    await api.client.advocacy.advocates.update(ADVOCATE, {
      boardId: BOARD,
      customFields: { '0CF000000000001': '0CO000000000002' },
    });

    expect(form(api.requests[0].body)).toEqual({
      boardId: BOARD,
      'customFields[0CF000000000001]': '0CO000000000002',
    });
  });

  it('update rejects with the field the API names when it refuses the answer', async () => {
    // AdvocateController.php:187-191: the error is keyed by the field that failed, with HTTP 400.
    const api = createFakeApi([
      new Response(
        JSON.stringify({
          Result: false,
          Errors: { Advocacy: { '0CF000000000001': 'Unknown custom field option ID' } },
        }),
        { status: 400, headers: { 'content-type': 'application/json' } },
      ),
    ]);

    await expect(
      api.client.advocacy.advocates.update(ADVOCATE, {
        boardId: BOARD,
        customFields: { '0CF000000000001': '0CO999999999999' },
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      errors: { Advocacy: { '0CF000000000001': 'Unknown custom field option ID' } },
    });
  });

  it('update rejects when the answers fail to save after the role was saved', async () => {
    // AdvocateUpdateModule.php:153-157 saves the role, then :195-209 reports the custom fields;
    // AdvocateController.php:806-811 answers 400 with that error.
    const api = createFakeApi([
      new Response(
        JSON.stringify({
          Result: false,
          Errors: { Advocacy: { customFields: 'Role updated, but failed to update custom fields' } },
          Codes: [],
        }),
        { status: 400, headers: { 'content-type': 'application/json' } },
      ),
    ]);

    await expect(
      api.client.advocacy.advocates.update(ADVOCATE, {
        boardId: BOARD,
        role: 'champion',
        customFields: { '0CF000000000001': '0CO000000000002' },
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      errors: { Advocacy: { customFields: 'Role updated, but failed to update custom fields' } },
    });
  });

  it('bulkUpdate posts each entry in bracket form and resolves with the refused ones in Errors', async () => {
    // AdvocateController.php:542-627, 353-366: updated users in Users, refused entries in Errors by
    // their 1-based index (:176-185), Result true even when some entries fail.
    const reply = {
      Result: true,
      Users: [
        { Id: '00A000000000001', Name: 'Jane Smith', Email: 'jane@example.com' },
        { Id: '00A000000000002', Name: 'John Doe', Email: 'john.doe@example.com' },
      ],
      Errors: [
        {
          Id: 3,
          Data: { userId: '00A000000000003', customFields: { '0CF000000000001': '0CO999999999999' } },
          ErrorField: '0CF000000000001',
          ErrorMessage: 'Unknown custom field option ID',
        },
      ],
    };
    const api = createFakeApi([reply]);

    const result = await api.client.advocacy.advocates.bulkUpdate({
      boardId: BOARD,
      users: [
        { userId: '00A000000000001', role: 'contributor' },
        { userId: '00A000000000002', customFields: { '0CF000000000001': '0CO000000000001' } },
        { userId: '00A000000000003', customFields: { '0CF000000000001': '0CO999999999999' } },
      ],
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/advocate/bulk-update` }]);
    expect(form(api.requests[0].body)).toEqual({
      boardId: BOARD,
      'users[0][userId]': '00A000000000001',
      'users[0][role]': 'contributor',
      'users[1][userId]': '00A000000000002',
      'users[1][customFields][0CF000000000001]': '0CO000000000001',
      'users[2][userId]': '00A000000000003',
      'users[2][customFields][0CF000000000001]': '0CO999999999999',
    });
    expect(result).toEqual({ Users: reply.Users, Errors: reply.Errors });
    expect(result.Errors.map((error) => error.Id)).toEqual([3]);
  });

  it('bulkUpdate resolves with an empty Errors when every entry is updated', async () => {
    // AdvocateController.php:353-366 adds Errors only when there are some.
    const users = [{ Id: '00A000000000001', Name: 'Jane Smith', Email: 'jane@example.com' }];
    const api = createFakeApi([{ Result: true, Users: users }]);

    const result = await api.client.advocacy.advocates.bulkUpdate({
      boardId: BOARD,
      users: [{ userId: '00A000000000001', role: 'champion' }],
    });

    expect(result).toEqual({ Users: users, Errors: [] });
  });

  it('bulkUpdate reports an entry whose role was saved but whose answers were not', async () => {
    // AdvocateUpdateModule.php:153-157 saves the roles first; when saving the answers throws,
    // :195-209 moves each entry with answers from the updated users to the errors.
    const error = {
      Id: 1,
      Data: {
        userId: '00A000000000001',
        role: 'champion',
        customFields: { '0CF000000000001': '0CO000000000002' },
      },
      ErrorField: 'customFields',
      ErrorMessage: 'Role updated, but failed to update custom fields',
    };
    const api = createFakeApi([{ Result: true, Users: [], Errors: [error] }]);

    const result = await api.client.advocacy.advocates.bulkUpdate({
      boardId: BOARD,
      users: [error.Data],
    });

    expect(result).toEqual({ Users: [], Errors: [error] });
  });

  it('bulkUpdate names the request when a successful answer has no list of users', async () => {
    const api = createFakeApi([{ Result: true }]);

    await expect(
      api.client.advocacy.advocates.bulkUpdate({
        boardId: BOARD,
        users: [{ userId: '00A000000000001', role: 'champion' }],
      }),
    ).rejects.toThrow("The response from POST /advocate/bulk-update (status 200) has no 'Users'");
  });

  it('listCustomFields asks for the board and returns its fields with their options', async () => {
    // AdvocateController.php:683-696, 121-131: CustomField::getData (CustomField.php:58-78).
    const fields = [
      {
        ID: '0CF000000000001',
        FieldName: 'Department',
        Description: "Advocate's department",
        IsRequired: true,
        IsShownInSelfSignUp: false,
        Options: [
          { ID: '0CO000000000001', Value: 'Marketing' },
          { ID: '0CO000000000002', Value: 'Sales' },
        ],
      },
      {
        ID: '0CF000000000002',
        FieldName: 'Region',
        Description: '',
        IsRequired: false,
        IsShownInSelfSignUp: true,
        Options: [],
      },
    ];
    const api = createFakeApi([{ Result: true, CustomFields: fields }]);

    const result = await api.client.advocacy.advocates.listCustomFields(BOARD);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/advocate/custom-fields?boardId=${BOARD}`, body: undefined },
    ]);
    expect(result).toEqual(fields);
  });

  it('listCustomFields returns [] for a board without custom fields', async () => {
    const api = createFakeApi([{ Result: true, CustomFields: [] }]);

    expect(await api.client.advocacy.advocates.listCustomFields(BOARD)).toEqual([]);
  });

  it('list sends the docs example search as the API reads it', async () => {
    // AdvocatesQueryParser.php:91-99,101-104,152-158; the docs example is
    // ?boardId=brd000000000001&q=jane&lastSeen=30&_order=shares,0.
    const row = {
      Email: 'jane@example.com',
      Id: ADVOCATE,
      LastBoardLogin: '2026-06-01 08:00:00',
      Name: 'Jane Smith',
      PictureUrl: null,
      LastSeen: '2026-06-01 08:00:00',
      Shares: 4,
      RoleId: 'contributor',
      Role: 'contributor',
      CustomFields: [],
      BoardJoinDate: '2026-01-10 09:00:00',
      AgentId: null,
      AdvocateBoardAgentPostMode: null,
      Leaderboards: [],
    };
    const api = createFakeApi([{ Result: true, Items: [row], Total: 1 }]);

    const page = await api.client.advocacy.advocates.list({
      boardId: BOARD,
      q: 'jane',
      lastSeen: 30,
      _order: 'shares,0',
    });

    const url = new URL(api.requests[0].url);
    expect(`${url.origin}${url.pathname}`).toBe(`${API}/advocate`);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      boardId: BOARD,
      q: 'jane',
      lastSeen: '30',
      _order: 'shares,0',
    });
    expect(page).toEqual({ Items: [row], Total: 1 });
  });

  it('list sends the role, custom field, leaderboard and share filters in the forms the parser reads', async () => {
    // AdvocatesQueryParser.php:34-51 (role, leaderboard: one or a list), 116-137 (sharesPeriod,
    // shareAmountOperator, shareAmountValue), 139-142 (_count 1-100), 179-187 and 240-275
    // (customFields keyed by field id, an option id, a list of them, or none).
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    await api.client.advocacy.advocates.list({
      boardId: BOARD,
      role: ['contributor', 'champion'],
      customFields: { '0CF000000000001': ['0CO000000000001', 'none'], '0CF000000000002': 'none' },
      leaderboard: 'none',
      sharesPeriod: 90,
      shareAmountOperator: '>=',
      shareAmountValue: 5,
      _count: 10,
    });

    const query = [...new URL(api.requests[0].url).searchParams];
    expect(query).toEqual([
      ['boardId', BOARD],
      ['role[]', 'contributor'],
      ['role[]', 'champion'],
      ['customFields[0CF000000000001][]', '0CO000000000001'],
      ['customFields[0CF000000000001][]', 'none'],
      ['customFields[0CF000000000002]', 'none'],
      ['leaderboard', 'none'],
      ['sharesPeriod', '90'],
      ['shareAmountOperator', '>='],
      ['shareAmountValue', '5'],
      ['_count', '10'],
    ]);
  });
});

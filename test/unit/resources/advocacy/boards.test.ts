import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { BOARD, boardRow } from '../../../fixtures/advocacy/rows.js';

const API = 'https://api.oktopost.com/v2';

describe('advocacy.boards', () => {
  it('get reads the board and resolves to it, Config included', async () => {
    // BoardController::getAction answers ['Board' => the QueryBoards row] (BoardController.php:24-43).
    const board = boardRow(1);
    const api = createFakeApi([{ Result: true, Board: board }]);

    const result = await api.client.advocacy.boards.get(BOARD);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/board/${BOARD}`, body: undefined },
    ]);
    expect(result).toEqual(board);
  });

  it('get keeps the custom fields of the board and the teams the API adds', async () => {
    // QueryBoards.php:186-198 adds CustomFields from CustomField::getData (CustomField.php:58-78);
    // BoardController.php:32-40 adds the teams of an account that has teams.
    const board = {
      ...boardRow(1),
      CustomFields: [
        {
          ID: '0CF000000000001',
          FieldName: 'Region',
          Description: '',
          IsRequired: true,
          IsShownInSelfSignUp: true,
          Options: [{ ID: '0CO000000000001', Value: 'EMEA' }],
        },
      ],
      Teams: [{ Id: '025000000000001', Name: 'EMEA' }],
    };
    const api = createFakeApi([{ Result: true, Board: board }]);

    const result = await api.client.advocacy.boards.get(BOARD);

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}/board/${BOARD}` }]);
    expect(result).toEqual(board);
  });

  it('list sends no parameters and resolves to the page of boards', async () => {
    // BoardController::indexAction answers JsonResponse::query() over QueryBoards
    // (BoardController.php:45-53, JsonResponse.php:240-256).
    const boards = [boardRow(1), boardRow(2)];
    const api = createFakeApi([{ Result: true, Items: boards, Total: 2 }]);

    const page = await api.client.advocacy.boards.list();

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}/board`, body: undefined }]);
    expect(page).toEqual({ Items: boards, Total: 2 });
  });
});

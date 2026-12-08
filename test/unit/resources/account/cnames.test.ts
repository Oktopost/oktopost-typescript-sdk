import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

// JsonResponse::success() (library/Oktopost/Web/JsonResponse.php:200-203).
const SUCCESS = { Result: true };

// QueryCname.php:21-27 selects these columns for a list row.
const row = {
  Id: '0CN000000000001',
  Created: '2026-11-02 09:00:00',
  Modified: '2026-11-02 09:00:00',
  Name: 'go.example.com',
  AccountId: '001000000000001',
};

// CnameController.php:77,97 answer Cname::toArray() without IsDeleted (Cname.php:27-35,
// ObjectionLiteEntity.php:19-26).
const cname = {
  ...row,
  IsSecure: false,
  NextGenerateDate: '2026-12-02 09:00:00',
  CertificateState: 'pending',
  CertificateId: null,
};

describe('account.cnames at the fetch boundary', () => {
  it('list sends GET /cname and resolves to the page JsonResponse::query() answers', async () => {
    // CnameController.php:44-49.
    const api = createFakeApi([{ Result: true, Items: [row], Total: 1 }]);

    const page = await api.client.account.cnames.list();

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}/cname`, body: undefined }]);
    expect(page).toStrictEqual({ Items: [row], Total: 1 });
  });

  it('create posts the name and resolves to the new CNAME', async () => {
    // CnameController.php:60-78 reads cname.
    const api = createFakeApi([{ Result: true, Cname: cname }]);

    const result = await api.client.account.cnames.create({ cname: 'go.example.com' });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/cname`, body: 'cname=go.example.com' },
    ]);
    expect(result).toStrictEqual(cname);
  });

  it('update posts the name to /cname/:id, which the API routes to putAction', async () => {
    // Zend/Rest/Route.php:209-212; CnameController.php:80-98.
    const renamed = { ...cname, Name: 'go.example.org' };
    const api = createFakeApi([{ Result: true, Cname: renamed }]);

    const result = await api.client.account.cnames.update('0CN000000000001', {
      cname: 'go.example.org',
    });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/cname/0CN000000000001`, body: 'cname=go.example.org' },
    ]);
    expect(result).toStrictEqual(renamed);
  });

  it('delete sends DELETE /cname/:id and resolves to undefined', async () => {
    // CnameController.php:100-115.
    const api = createFakeApi([SUCCESS]);

    const result = await api.client.account.cnames.delete('0CN000000000001');

    expect(api.requests).toMatchObject([
      { method: 'DELETE', url: `${API}/cname/0CN000000000001`, body: undefined },
    ]);
    expect(result).toBeUndefined();
  });
});

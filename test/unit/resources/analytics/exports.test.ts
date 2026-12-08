import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2/bi-export';

// ExportResponseFormatter::format (ExportResponseFormatter.php:231-242): the type and time range by
// their display names, the schedule as a sentence, and an S3 destination with its key and secret
// blanked (:206-227) from the stored S3Config (S3Config.php:23-31).
const exportItem = {
  Id: '032000000000001',
  DestinationType: 'S3_bucket',
  Destination: {
    Key: '',
    Secret: '',
    BucketName: 'reports',
    Path: '/oktopost/weekly',
    Region: 'us-east-1',
  },
  Type: 'Posts',
  Frequency: 'Every Monday at 09:00 AM',
  TimeRange: 'Last 7 Days',
  Status: 'active',
};

describe('analytics.exports at the fetch boundary', () => {
  it('get resolves to the Export with the date and link of its last file', async () => {
    // BiExportController::getAction adds LastRunDate and LastRunFile once a file is valid
    // (BiExportController.php:21-48, 69-91).
    const lastRun = {
      LastRunDate: '2026-12-07 09:04:12',
      LastRunFile: 'https://exports.example.com/032000000000001/posts.csv',
    };
    const api = createFakeApi([
      { Result: true, Export: { ...exportItem, ...lastRun } },
      { Result: true, Export: exportItem },
    ]);

    const withFile = await api.client.analytics.exports.get(exportItem.Id);
    const withoutFile = await api.client.analytics.exports.get(exportItem.Id);

    expect(api.requests.map((r) => `${r.method} ${r.url} ${r.body}`)).toEqual([
      `GET ${API}/032000000000001 undefined`,
      `GET ${API}/032000000000001 undefined`,
    ]);
    expect(withFile).toStrictEqual({ ...exportItem, ...lastRun });
    expect(withoutFile).toStrictEqual(exportItem);
  });

  it('list sends the status, page and order it is given and gives the Exports as Items', async () => {
    // BiExportController::indexAction answers Total and Exports (BiExportController.php:50-67).
    const api = createFakeApi([{ Result: true, Total: 21, Exports: [exportItem] }]);

    const page = await api.client.analytics.exports.list({
      status: 'active',
      _page: 1,
      _order: 'last,0',
    });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}?status=active&_page=1&_order=last%2C0`, body: undefined },
    ]);
    expect(page).toStrictEqual({ Items: [exportItem], Total: 21 });
  });

  it('list sends no query when given no params', async () => {
    const api = createFakeApi([{ Result: true, Total: 0, Exports: [] }]);

    const page = await api.client.analytics.exports.list();

    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([`GET ${API}`]);
    expect(page).toStrictEqual({ Items: [], Total: 0 });
  });
});

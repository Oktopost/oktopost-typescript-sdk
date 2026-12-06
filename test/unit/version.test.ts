import { readFileSync } from 'node:fs';
import { SDK_VERSION } from '../../src/version.js';

describe('SDK_VERSION', () => {
  it('is the version in package.json, which the Release workflow sets from the tag', () => {
    const { version } = JSON.parse(
      readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
    );
    expect(SDK_VERSION).toBe(version);
  });
});

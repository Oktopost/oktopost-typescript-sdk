import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../../scripts/release-tag.mjs', import.meta.url));
const registry = `
  import childProcess from 'node:child_process';
  import { syncBuiltinESMExports } from 'node:module';
  childProcess.spawnSync = (command, args) => {
    if (command !== 'npm' || args[0] !== 'view') throw new Error('unexpected command');
    if (process.env.OFFLINE) return { status: 1, stderr: 'registry unavailable' };
    const value = args[2] === 'versions' ? ['2.0.0', '3.0.0-rc.1'] : '2.0.0';
    return { status: 0, stdout: JSON.stringify(value) };
  };
  syncBuiltinESMExports();
`;

function check(tag: string, offline = false) {
  const directory = mkdtempSync(join(tmpdir(), 'release-'));
  const output = join(directory, 'output');
  try {
    const result = spawnSync(
      process.execPath,
      ['--import', 'data:text/javascript,' + encodeURIComponent(registry), script, tag],
      {
        encoding: 'utf8',
        env: { GITHUB_OUTPUT: output, OFFLINE: offline ? '1' : '' },
      },
    );
    return {
      status: result.status,
      error: result.stderr,
      output: result.status === 0 ? readFileSync(output, 'utf8') : undefined,
    };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

describe('release tag', () => {
  it.each([
    ['3.0.0', 'latest'],
    ['3.0.0-rc.2', 'next'],
  ])('publishes %s under %s', (version, tag) => {
    expect(check(version)).toMatchObject({
      status: 0,
      output: `version=${version}\ndist-tag=${tag}\n`,
    });
  });

  it.each([
    ['v3.0.0', 'not a release version'],
    ['3.0.0-rc.1', 'already on npm'],
    ['1.9.1', 'below'],
    ['2.0.0-beta', 'below'],
  ])('refuses %s', (version, reason) => {
    expect(check(version)).toMatchObject({ status: 1, error: expect.stringContaining(reason) });
  });

  it('stops on a registry error', () => {
    expect(check('3.0.0', true)).toMatchObject({
      status: 1,
      error: expect.stringContaining('registry unavailable'),
    });
  });
});

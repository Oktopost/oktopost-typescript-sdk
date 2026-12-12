import { spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';

const NUMBER = '(0|[1-9]\\d*)';
const PRERELEASE_ID = '(?:0|[1-9]\\d*|\\d*[A-Za-z-][0-9A-Za-z-]*)';
const RELEASE_TAG = new RegExp(
  `^${NUMBER}\\.${NUMBER}\\.${NUMBER}(-${PRERELEASE_ID}(?:\\.${PRERELEASE_ID})*)?$`,
);

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

function npmView(spec, field) {
  const result = spawnSync('npm', ['view', spec, field, '--json'], { encoding: 'utf8' });
  if (result.status !== 0) {
    if (/E404/.test(result.stderr)) return undefined;
    fail(`npm view ${spec} ${field} failed:\n${result.stderr}`);
  }
  return result.stdout.trim() ? JSON.parse(result.stdout) : undefined;
}

function releaseOf(version) {
  return version.split('-')[0].split('.').map(Number);
}

const tag = process.argv[2];
const match = RELEASE_TAG.exec(tag ?? '');
if (!match) {
  fail(`Tag "${tag}" is not a release version. Use a bare semver tag such as 3.0.0 or 3.1.0-rc.1.`);
}

const { name } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const published = [npmView(name, 'versions') ?? []].flat();
if (published.includes(tag)) fail(`${name}@${tag} is already on npm.`);

const latest = npmView(name, 'dist-tags.latest');
const isPrerelease = match[4] !== undefined;
if (latest) {
  const [x, y] = [tag, latest].map(releaseOf);
  const order = x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
  if (order < 0 || (order === 0 && isPrerelease)) {
    fail(
      `${tag} is below ${name}@${latest} (latest). Releases from main only move forward; a fix for an older major needs its own release setup.`,
    );
  }
}
const distTag = isPrerelease ? 'next' : 'latest';

console.log(`version ${tag}, npm dist-tag ${distTag} (latest is ${latest ?? 'none'})`);
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `version=${tag}\ndist-tag=${distTag}\n`);
}

# Contributing

## Setup

- Node.js: the version in `.nvmrc`, which is also the `engines` floor. CI runs that version and the newest Node.js LTS line (26). When the floor moves, change `.nvmrc`, `engines`, the CI matrix and `@types/node` together; raising it is a breaking change.
- `npm ci` installs the toolchain. The package has no runtime dependencies; keep it that way.

## Checks

`npm run check` is the gate. CI and the Release workflow run it, and every change must pass it before review. It runs, in order:

| Script                  | What it does                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `npm run typecheck`     | `tsc --noEmit` over `src/` and `test/`                                                         |
| `npm run lint`          | ESLint over `src/`, `test/`, `examples/`, `scripts/` and the config files                      |
| `npm run format:check`  | Prettier over `src/`, `test/`, `docs/`, `examples/`, `scripts/`, `.github/` and the root files |
| `npm test`              | Vitest unit tests                                                                              |
| `npm run check:package` | Builds, packs the tarball and checks it as a consumer gets it (below)                          |

`npm run check:package` (`scripts/check-package/check-package.mjs`) installs the packed tarball into a temporary consumer project and checks:

- that the packed `package.json` has no dependencies of any kind and no install scripts;
- its `engines` against `scripts/check-package/engines.json`, so that the Node.js floor does not move unnoticed;
- `attw` (Are the Types Wrong) and `publint --strict` on the tarball;
- the export names of every entry point (`oktopost`, `oktopost/webhooks`), value and type-only, for both `import` and `require`, from the declarations and at runtime, against `scripts/check-package/exports.json`;
- the declarations of every entry point, for both `import` and `require`, against `scripts/check-package/declarations/<entry>.d.ts`: the shipped `.d.ts` printed without comments, top-level declarations sorted by name, formatted by Prettier. A changed signature, a removed field or a parameter that becomes required shows up as a diff of these files;
- that every type in the shipped declarations is exported, so a consumer can name every type a public signature uses. `DECLARED_NOT_EXPORTED` at the top of the script lists the ones left out on purpose, each with its reason (`BaseResource`, the base class of the resource classes);
- that the runtime `SDK_VERSION` equals the packed `package.json` version;
- that the main entry loads and authenticates a call with `globalThis.Buffer` deleted, for both `import` and `require`, sending the Basic header of non-ASCII credentials as UTF-8;
- a consumer typecheck of every entry point, importing every exported name, under `moduleResolution` `node16`, `nodenext`, `bundler` and `node10`, with `skipLibCheck: false`;
- that `examples/*.ts` and the TypeScript snippets in the packed `README.md` and in `docs/migrating-to-3.md` compile against the package, with the `esnext.array` lib added for `Array.fromAsync`. Every consumer compile runs with `strict` and `exactOptionalPropertyTypes`, as strict consumers do, so an optional field that a consumer may set to `undefined` must say `| undefined` (`examples/cancel-a-call.ts` forwards an optional signal that way). ESLint checks that in `src/` for the types whose name ends in `Params`, `Options`, `Filter`, `Filters`, `Input`, `Changes`, `AdvocateEntry` or `Base`: give the type of a parameter, or of an object inside one, such a name, and the type of a result another. Snippets may use the free names declared in `scripts/check-package/snippet-globals.d.ts` (`client`, `rawBody`, ...); add one there when a new snippet needs it. In the migration guide, a snippet that shows code for an older version opens with ` ```ts before ` and is not compiled. It must start with `// Before`, and a snippet that starts with it must have the marker. Any other word after `ts` fails the check, and so does a `js` snippet, which nothing would compile.

When a check fails, the script keeps the tarball and the consumer project and prints their path, so the failing `tsc -p <tsconfig>` can be rerun by hand.

A failure we have to live with for a while goes into `EXPECTED_FAILURES` at the top of the script, with its reason; the list is empty now. An expected failure still runs and is reported; once it passes, the run fails until its entry is removed, so a fix switches the check on.

Changing the public API on purpose: run `npm run check:package -- --update-exports`. It rewrites `exports.json` (export names), `declarations/` (signatures) and `engines.json` (the Node.js floor). Review the diffs and describe the change in `CHANGELOG.md`. [docs/versioning.md](docs/versioning.md) says which changes are breaking, and what the snapshots do not show.

`npm run format` formats the same paths as `format:check`.

## Commits and pull requests

- Conventional Commits with the ticket as scope: `type(TICKET-123): summary`. Types: feat, fix, refactor, perf, test, docs, style, build, ci, chore, revert.
- One pull request per change, filled in from `.github/pull_request_template.md`. Every user-visible change gets a `CHANGELOG.md` entry: breaking changes under "Breaking", and a type that was wrong about the API under "Fixed (type change)" ([docs/versioning.md](docs/versioning.md)).

## Releasing

The version lives only in the git tag. `package.json` keeps `1.1.0` as a placeholder; do not bump it. The Release workflow sets the version from the tag before it builds.

The Release workflow relies on the `release` environment with its required reviewer, the tag ruleset and the npm trusted publisher. `docs/repository-settings.md` lists these and the other repository and npm settings.

1. Merge the release changes, including the `CHANGELOG.md` entry, into `main`. The kind of the changes decides the version ([docs/versioning.md](docs/versioning.md)).
2. Tag the merge commit on `main` with the bare version and push the tag: `git tag -a 3.1.0 -m 3.1.0 && git push origin 3.1.0`. No `v` prefix.
3. The Release workflow (`.github/workflows/release.yml`):
   - refuses a tag whose commit is not on the first-parent history of `main` (a commit that was once its tip), a tag that is not a semver version, a version that is already on npm, and a version below the current `latest`;
   - sets the version from the tag, runs `npm run check` and keeps the checked tarball;
   - waits in the `release` environment for approval, then publishes that exact tarball with npm trusted publishing (OIDC) and provenance.
4. npm dist-tags: a prerelease (`3.1.0-rc.1`) goes to `next`; anything else becomes `latest`. When two releases wait for approval, approve the lower version first, and let its publish job finish before you approve the next. npm refuses a stable version below one that is already published, but it compares and publishes in two requests: two jobs that run at the same time can both pass, and the one that ends last sets `latest`. Releases from `main` only move forward: this workflow cannot release a fix for an older major (a backport), which needs its own release setup first.

Do not publish from a laptop. `prepublishOnly` runs `npm run check` as a guard, but only the workflow publishes with provenance.

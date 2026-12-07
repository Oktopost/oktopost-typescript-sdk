# Notes for coding agents

Read `CONTRIBUTING.md` first; it has the commands, the checks and the release procedure.

- Run `npm run check` before you report a change as done, and report its result. A change that fails it is not done.
- `oktopost` is a public npm package. Every export is a promise to consumers: do not add, remove or rename one, or change its signature, without updating the snapshots in `scripts/check-package/` (`exports.json` and `declarations/`, both written by `npm run check:package -- --update-exports`) and adding a `CHANGELOG.md` entry. Removing or renaming one, removing a field or making a parameter required is a breaking change.
- Keep `examples/` and the TypeScript snippets in `README.md` compiling; `check:package` compiles them against the packed package.
- Never bump `version` in `package.json` or edit `dist/`. The release tag sets the version (see Releasing in `CONTRIBUTING.md`).
- Tests assert behaviour where the request leaves the SDK: the URL, method, body and the parsed response at the `fetch` boundary. Shape response bodies from the API's server code, not from the public docs, which are wrong in places. No tests that restate the implementation and no mocks of the unit under test.
- Comments only for an external constraint the code cannot show, with the reason. Otherwise encode it in names, guards, constants or tests.
- Commits: `type(TICKET-123): summary` (Conventional Commits, ticket as scope). Ticket IDs never go into identifiers, file names or test names.

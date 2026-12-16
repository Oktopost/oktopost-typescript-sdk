# Repository and npm settings

The workflows in `.github/workflows/` assume the settings below. They need admin rights on the GitHub repository or organization, and maintainer rights on the `oktopost` npm package. Nothing here is set from code.

A release needs three of them: the environment `release`, the tag ruleset and the npm trusted publisher.

## Branch `main`

- Require a pull request and a review from code owners.
- Name at least two owners, or a team, in `.github/CODEOWNERS`, and require an approval count only when at least two people can approve: GitHub does not let authors approve their own pull requests.
- Require these status checks to pass in a repository ruleset, with the branch up to date before merging. They come from `.github/workflows/ci.yml`:
  - `check (Node 24.22.3)`
  - `check (Node 26)`

  The names follow the CI matrix. When the matrix changes, update this list and the ruleset together.

- Block force pushes and deletion.

## Release tags (tag ruleset)

- Target: all tags (`*`).
- Restrict creation to the people who release.
- Block updates and deletions, so a published tag cannot be moved to another commit.

## Environment `release`

The publish job in `.github/workflows/release.yml` runs in this environment.

- Required reviewers: the people who approve releases.
- Turn on "Prevent self-review" only when at least two people can approve. It stops the person who pushed the tag from approving it, so with one approver no release could pass.
- Deployment branches and tags: selected tags only, matching `*.*.*`.
- No environment secrets: publishing uses OIDC.

## npm package `oktopost`

- Trusted publisher (GitHub Actions): repository `Oktopost/oktopost-typescript-sdk`, workflow `release.yml`, environment `release`. With the environment protected, only a run that passed the approval can publish.
- Publishing access: "Require two-factor authentication and disallow tokens", so nothing but the trusted publisher can publish.

## GitHub Actions

- Workflow permissions: read repository contents by default. Do not allow GitHub Actions to create or approve pull requests.
- Require actions to be pinned to a full commit SHA. The workflows already pin every action; Dependabot (`.github/dependabot.yml`) updates the pins.
- Allowed actions: GitHub-owned actions are enough for these workflows.

## Security

- Dependabot alerts and Dependabot security updates.
- Secret scanning with push protection.
- Private vulnerability reporting.

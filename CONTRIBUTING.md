# Contributing

This repository publishes <https://apolenkov.github.io/> with GitHub Pages. Changes reach
every visitor of the domain, so keep them small, reviewed and covered by the checks below.

## What lives where

- `index.html` — the landing page with three cards, no scripts and no outside resources.
- `ai-pdlc-learning/`, `onec-ai-guide/` — redirect stubs for old addresses.
- `404.html` and `404.js` — the custom 404 page that keeps deep old paths working.
- `portfolio-site/index.html` — StatiCrypt ciphertext generated elsewhere; never hand-edit it.
- `scripts/check-urls.ts` — old and new public addresses with their expected responses.
- `scripts/encrypted-shell.ts` — digest of the deck's login page without its ciphertext and salt.
- `scripts/*.test.ts` — tests of the published files, the 404 redirect and the address check.

## Running the checks

You need Node.js 26.7 or newer.

```sh
npm ci
npm run check
```

The pre-commit hook also scans staged changes for secrets with [gitleaks](https://github.com/gitleaks/gitleaks); install it first.

The same suite runs on every pull request. It covers the copied shared standard under
`standards/` (verified against `standards/version.json` hashes), types, lint, formatting, spelling,
file naming, module layers, unused exports, duplicate code and unit tests with coverage. The
coverage floors apply to `404.js` and `scripts/**`: the tests read the published HTML files and the
address table, they do not run a browser. A separate CI job scans the files for secrets with
gitleaks (`.gitleaks.toml`).

## Proposing a change

1. Branch from `main` and keep one change per branch.
2. Update the tests that describe the published files (`scripts/*.test.ts`) together with the files.
3. Write commit titles as Conventional Commits: `type(scope)!: description`, for example
   `fix(404): keep a deep old path in the redirect`.
4. Open a pull request; CI must be green before the change is merged.

Security issues do not go through a pull request: report them privately, see
[SECURITY.md](SECURITY.md).

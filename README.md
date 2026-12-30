# apolenkov.github.io

![Four frames introduce one personal site with three projects: a password-protected portfolio,
an analysis course from request to testable requirement in English, Russian and Hebrew, and
a guide to AI in 1C development in Russian.](docs/gif/overview.gif)

What GitHub Pages serves at <https://apolenkov.github.io/>. A visitor gets a landing page with
cards to the three published sites — the portfolio deck, the course on analysis with AI agents
and the guide to AI in 1C development — and old addresses keep working through the redirect
stubs and the custom 404 page. Pages serves the committed files as they are; the two redirect
stubs are the one place where a committed page is generated, and tests keep it equal to its build.
For a maintainer, the sections below list what is published and how to check a change before
it reaches the domain.

## Contents

What is published from this repository:

- `index.html`, served as `/` — the landing with cards to `/portfolio-site/`,
  `/ai-pdlc-learning-site/` (English, Russian, Hebrew) and `/onec-ai-guide-site/` (in Russian).
- `portfolio-site/` — the password-protected profile deck, published at
  <https://apolenkov.github.io/portfolio-site/>
  ([demo recording](https://github.com/apolenkov/apolenkov.github.io/releases/download/media-v1/demo.gif)).
- `/ai-pdlc-learning/` (English, Russian, Hebrew) and `/onec-ai-guide/` (in Russian) — small
  redirect stubs with a meta refresh and a canonical link, so the old addresses keep working.
- `404.html` and `404.js` — a custom 404 page that keeps a deep old path and sends it to the same path
  under the new project site.
- `standards/` — a hash-pinned copy of the shared code standard; `npm run standards:verify` verifies
  the copies against `standards/version.json` before the other checks run.
- [scripts/check-urls.ts](scripts/check-urls.ts) — old and new addresses with their expected HTTP codes
  and redirect targets.
- [scripts/build-stubs.ts](scripts/build-stubs.ts) — the one template and the two records the redirect
  stubs are built from; `npm run build:stubs` rewrites the committed pages, and the unit tests fail when
  a committed page no longer matches its build.
- `docs/gif/` — `overview.gif`, the animation above, and its source `scene.html`; the scene uses a
  `noindex` meta tag to ask search engines not to index it. Search visibility is not guaranteed.

The deck source is private. Its build script generates `portfolio-site/index.html`, a
[StatiCrypt](https://github.com/robinmoisson/staticrypt) ciphertext, so do not edit it by hand.
Without the password a visitor sees only the login form. Search engines are asked not to index the
deck via its `noindex, nofollow` meta tag (`robots.txt` allows crawling so search engines can read
that tag); the landing stays indexable.
`scripts/check-site.test.ts` checks the reviewed login shell and the structural format of its ciphertext
and salt. It does not authenticate or decrypt the deck.

To preview the layout only, open `index.html` in a browser. It loads no scripts or outside
resources; the strict Content-Security-Policy in it keeps it that way. The absolute card paths do
not work from a `file://` URL. To follow local links, run `python3 -m http.server 8000` from the
repository root and open <http://localhost:8000/>. The course and guide are published from separate
repositories, so follow their published URLs, not localhost, to check those links.

## Running checks

Install Node.js 26.7 or newer and [Gitleaks 8.30.1](CONTRIBUTING.md#running-the-checks)
before running the same checks as CI. The hook tests use the Gitleaks binary on your PATH.

```sh
npm ci
npm run check
```

`npm run check` runs the copied standard's hash check, types, lint, formatting, spelling, file
naming, module layers, unused exports, duplicate code and unit tests with coverage floors.
The test gate also requires the exact expected count in the Node TAP summary and no failed,
skipped, cancelled or todo tests. When adding or removing tests, update the count in
[scripts/check-results.ts](scripts/check-results.ts) in the same reviewed change. CI also
scans the files for secrets with [Gitleaks](https://github.com/gitleaks/gitleaks) and the rules in
`.gitleaks.toml`. Install Gitleaks 8.30.1, matching the version pinned in the
[workflow](.github/workflows/check.yml), and verify the download as described in
[CONTRIBUTING.md](CONTRIBUTING.md#running-the-checks). Then run the same scan locally:

```sh
gitleaks dir --config .gitleaks.toml --redact .
```

The `pre-commit` hook scans staged files with gitleaks too, so the `gitleaks` binary must be
installed before committing (see [CONTRIBUTING.md](CONTRIBUTING.md)).

After GitHub Pages publishes a change, check the live addresses (needs network, not part of
`npm run check`):

```sh
npm run check:urls
```

A deep old address is reported as verified only if its served 404 page and the attached
JavaScript module match the locally tested files, with the expected status, media type
and no unexpected response CSP. This is a fail-closed check, not a live browser test.

Contributions follow [CONTRIBUTING.md](CONTRIBUTING.md); security reports go to
[SECURITY.md](SECURITY.md).

## License

MIT, see [LICENSE](LICENSE).

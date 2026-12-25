# apolenkov.github.io

![Animation: four wide panels. First, a headline "One address sends every visitor straight to the
right site" above the three site paths, beside notes that two project sites moved and their old
addresses still redirect. Second, the published site files beside the flow from publishing a file
through GitHub Pages to a live address, with no build step. Third, two redirect stubs and the custom
404 page mapping each old address and deep path to its new site. Fourth, the summary "Publish a file
— it is live. Old course and guide links keep working" over a short list of what the repository
provides and which checks verify it.](docs/gif/overview.gif)

What GitHub Pages serves at <https://apolenkov.github.io/>. A visitor gets a landing page with
cards to the three published sites — the portfolio deck, the course on analysis with AI agents
and the guide to AI in 1C development — and old addresses keep working through the redirect
stubs and the custom 404 page. There is no build: Pages serves the committed files as they are.
For a maintainer, the sections below list what is published and how to check a change before
it reaches the domain.

## Contents

What is published from this repository:

- `index.html`, served as `/` — the landing with cards to `/portfolio-site/`,
  `/ai-pdlc-learning-site/ru/` and `/onec-ai-guide-site/`.
- `portfolio-site/` — the password-protected profile deck, published at
  <https://apolenkov.github.io/portfolio-site/>
  ([demo recording](https://github.com/apolenkov/apolenkov.github.io/releases/download/media-v1/demo.gif)).
- `/ai-pdlc-learning/`, `/onec-ai-guide/` — small redirect stubs with a meta refresh
  and a canonical link, so the old addresses keep working.
- `404.html` and `404.js` — a custom 404 page that keeps a deep old path and sends it to the same path
  under the new project site.
- `standards/` — a hash-pinned copy of the shared code standard; `npm run standards:verify` verifies
  the copies against `standards/version.json` before the other checks run.
- [scripts/check-urls.ts](scripts/check-urls.ts) — old and new addresses with their expected HTTP codes
  and redirect targets.
- `docs/gif/` — `overview.gif`, the animation above, and its source `scene.html`; the scene asks
  search engines not to index it (`noindex` meta tag), so only the GIF is reachable from search.

The deck source is private. Its build script generates `portfolio-site/index.html`, a
[StatiCrypt](https://github.com/robinmoisson/staticrypt) ciphertext, so do not edit it by hand.
Without the password a visitor sees only the login form. Search engines are asked not to index the
deck (`robots.txt` and a `noindex` meta tag); the landing stays indexable.
`scripts/check-site.test.ts` fails when anything outside the ciphertext of the login page changes.

To preview the landing locally, open `index.html` in a browser: it loads no scripts and no outside
resources; the strict Content-Security-Policy in it keeps it that way.

## Running checks

With Node.js 26.7 or newer, install the tools and run the same suite that CI runs on every
pull request:

```sh
npm ci
npm run check
```

`npm run check` runs the copied standard's hash check, types, lint, formatting, spelling, file
naming, module layers, unused exports, duplicate code and unit tests with coverage floors. CI also
scans the files for secrets with [gitleaks](https://github.com/gitleaks/gitleaks) and the rules in
`.gitleaks.toml`; to run the same scan locally:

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

Contributions follow [CONTRIBUTING.md](CONTRIBUTING.md); security reports go to
[SECURITY.md](SECURITY.md).

## License

MIT, see [LICENSE](LICENSE).

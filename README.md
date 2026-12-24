# apolenkov.github.io

Landing page published at <https://apolenkov.github.io/>. The landing has three cards:
the portfolio, the course on analysis with AI agents, and the guide to AI in 1C development.

## Contents

What is published from this repository:

- `/` — the landing with cards to `/portfolio-site/`, `/ai-pdlc-learning-site/ru/` and `/onec-ai-guide-site/`.
- `portfolio-site/` — the password-protected profile deck and, in `open-source/`, the open article,
  published at <https://apolenkov.github.io/portfolio-site/open-source/>
  ([demo recording](https://github.com/apolenkov/apolenkov.github.io/releases/download/media-v1/demo.gif)).
- `/open-source/`, `/ai-pdlc-learning/`, `/onec-ai-guide/` — small redirect stubs with a meta refresh
  and a canonical link, so the old addresses keep working.
- `404.html` and `404.js` — a custom 404 page that keeps a deep old path and sends it to the same path
  under the new project site.
- `standards/` — a hash-pinned copy of the shared code standard; `npm run standards:verify` verifies
  the copies against `standards/version.json` before the other checks run.
- [scripts/check-urls.ts](scripts/check-urls.ts) — old and new addresses with their expected HTTP codes
  and redirect targets.

The deck source is private. Its build script generates `portfolio-site/index.html`, a
[StatiCrypt](https://github.com/robinmoisson/staticrypt) ciphertext, so do not edit it by hand.
Without the password a visitor sees only the login form. Search engines are asked not to index the
deck (`robots.txt` and a `noindex` meta tag); the landing and the open article stay indexable.
`scripts/check-site.test.ts` fails when anything outside the ciphertext of the login page changes.

The open article is built outside this repository too: its build script generates
`portfolio-site/open-source/index.html`, so change the article at its source, not in this file.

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

After GitHub Pages publishes a change, check the live addresses (needs network, not part of
`npm run check`):

```sh
npm run check:urls
```

Contributions follow [CONTRIBUTING.md](CONTRIBUTING.md); security reports go to
[SECURITY.md](SECURITY.md).

## License

MIT, see [LICENSE](LICENSE).

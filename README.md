# apolenkov.github.io

Landing page of Alexander Polenkov at <https://apolenkov.github.io/>. The landing has three cards:
the portfolio, the course on analysis with AI agents, and the guide to AI in 1C development.

## Contents

What is published from this repository:

- `/` — the landing with cards to `/portfolio-site/`, `/ai-pdlc-learning-site/` and `/onec-ai-guide-site/`.
- `portfolio-site/` — staged files of the future `portfolio-site` repository: the password-protected
  profile deck and the open article. See `MIGRATION.md` for the transfer.
- `/open-source/`, `/ai-pdlc-learning/`, `/onec-ai-guide/` — small redirect stubs with a meta refresh
  and a canonical link, so the old addresses keep working after the repositories are renamed.
- `404.html` and `404.js` — a custom 404 page that keeps a deep old path and sends it to the same path
  under the new project site.
- `standards/` — a hash-pinned copy of the shared code standard; `npm run standards:check` verifies
  the copies against `standards/version.json` before the other checks run.
- [MIGRATION.md](MIGRATION.md) — the transfer plan, the merge order and the rollback.
- [scripts/check-urls.ts](scripts/check-urls.ts) — old and new addresses with their expected HTTP codes and redirect targets.

The deck source is private. Its build script generates `portfolio-site/index.html`, so do not edit the
ciphertext by hand. Search engines are asked not to index the deck (`robots.txt` and a `noindex` meta
tag); the landing and the open article stay indexable.

## Running checks

With Node.js 26 or newer, install the tools and run the same suite that CI runs on every
pull request:

```sh
npm ci
npm run check
```

Contributions follow [CONTRIBUTING.md](CONTRIBUTING.md); security reports go to
[SECURITY.md](SECURITY.md).

© 2026 apolenkov. Все права защищены.

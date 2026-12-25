# apolenkov.github.io

Public repository that GitHub Pages serves as <https://apolenkov.github.io/>: a landing page,
redirect stubs for moved sites, a 404 page and a password-protected deck.

## Layout

```
index.html, 404.html, 404.js, robots.txt   landing and the custom 404 page
portfolio-site/index.html                  deck, StatiCrypt ciphertext (generated)
ai-pdlc-learning/ onec-ai-guide/           redirect stubs for old addresses
scripts/                                   address check, deck shell digest, tests
standards/                                 hash-pinned copy of the shared code standard
```

## Checks

```sh
npm ci
npm run check        # local code and unit checks; run the separate Gitleaks scan from README.md
npm run check:urls   # live addresses, after publishing
```

## Never

- Hand-edit the generated pages, decrypt the deck or put its text anywhere in the repository.
- Edit `standards/`.
- Skip hooks (`--no-verify`) or add linter exceptions to get a check green.
- Add secrets, private names or local file paths: everything here is public.

Layout and public addresses: [README.md](README.md). Changes and commit style:
[CONTRIBUTING.md](CONTRIBUTING.md). Review rules: [REVIEW.md](REVIEW.md).

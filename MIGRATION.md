# Transfer plan: portfolio-site, ai-pdlc-learning-site, onec-ai-guide-site

This change prepares the public sites before the coordinator renames the repositories. Nothing in this
repository is renamed on GitHub by this pull request.

## Target

```text
apolenkov.github.io/                    landing with three cards (this repository)
├── /portfolio-site/                    new repository portfolio-site: deck and open article
│   └── /open-source/                   the open article
├── /ai-pdlc-learning-site/             ai-pdlc-learning renamed to ai-pdlc-learning-site
├── /onec-ai-guide-site/                onec-ai-guide renamed to onec-ai-guide-site
├── /open-source/                       stub -> /portfolio-site/open-source/
├── /ai-pdlc-learning/                  stub -> /ai-pdlc-learning-site/
├── /onec-ai-guide/                     stub -> /onec-ai-guide-site/
└── /404.html                            deep old paths -> the same path under the new site
```

GitHub redirects repository URLs after a rename, but it does not redirect GitHub Pages sites. The root
stubs keep the old page addresses alive: each one answers HTTP 200 with a meta refresh and a canonical
link to its new address. The root `404.html` covers deep old addresses: when a page under
`/ai-pdlc-learning/` or `/onec-ai-guide/` is gone, the page reads the old full path and sends it to the
same path under the new project site.

## What this pull request contains

1. The root `index.html` becomes a public landing with cards to the three sites.
2. `portfolio-site/` holds the complete files of the future repository: the StatiCrypt deck, the open
   article with its new canonical address, the demo image, `.nojekyll` and a README. The same files are
   served at `/portfolio-site/` until the new repository takes the path over.
3. `open-source/index.html`, `ai-pdlc-learning/index.html` and `onec-ai-guide/index.html` are redirect
   stubs with a `noindex` meta tag.
4. `404.html` and `404.js` keep deep old addresses: the custom 404 page maps the path prefix and
   preserves the query string and the fragment.
5. `robots.txt` opens the landing and both new project sites, allows the article under
   `/portfolio-site/open-source/`, and keeps the deck at `/portfolio-site/` closed to crawlers.
6. `scripts/check-urls.mjs` lists every old and new address with the expected HTTP code, the expected
   redirect target and a page marker. Deep old addresses are checked against the custom 404 page.

## Merge order

The root goes first, so the stubs and the 404 page exist before any project path disappears:

1. Merge this pull request (#13). The landing, the staged portfolio files, the three stubs and the
   404 page are published together. While `ai-pdlc-learning` and `onec-ai-guide` still exist under
   their old names, GitHub Pages serves their project sites at `/ai-pdlc-learning/` and
   `/onec-ai-guide/`; the same-named stub folders stay dormant. `/open-source/` starts redirecting at
   once, and `/portfolio-site/` serves the staged deck and the article. Wait for the root Pages
   deployment to finish before step 2.
2. Rename `ai-pdlc-learning` to `ai-pdlc-learning-site` and `onec-ai-guide` to `onec-ai-guide-site`.
   Both old project paths disappear in the same window.
3. Merge the base-path pull requests #63 (`ai-pdlc-learning`) and #26 (`onec-ai-guide`) immediately
   after the rename. The course workflow builds with the repository name it sees at that moment, so it
   publishes under `/ai-pdlc-learning-site/`; the guide publishes under `/onec-ai-guide-site/`. The new
   paths start answering after those two deployments, usually within minutes; until then the old stubs
   send readers to a new path that is not live yet.
4. Run `node scripts/check-urls.mjs`. It checks the landing, both new sites, the old root stubs and two
   deep old addresses that go through the custom 404 page.

Do not merge #63 or #26 before the rename: their builds would publish the new absolute paths while
GitHub Pages still serves the old project paths. Do not rename before #13 is published: the old root
addresses would then have no stub and no 404 page.

The first merge removes nothing. The old project sites keep their paths while their repositories keep
their names, and the new landing and the staged portfolio files are new paths. The `/open-source/`
stub points at the article staged by the same merge.

## portfolio-site

The `portfolio-site/` folder is a ready repository snapshot, not a second copy of the article:

1. Create the public repository `apolenkov/portfolio-site` and copy the contents of `portfolio-site/`
   into its root. Keep `.nojekyll`. Publish GitHub Pages from the `main` branch root.
2. Open <https://apolenkov.github.io/portfolio-site/> and
   <https://apolenkov.github.io/portfolio-site/open-source/>; the deck must show the StatiCrypt form and
   the article must show its heading.
3. If the project site does not take the path over from the staging folder, remove `portfolio-site/`
   from this repository in a follow-up pull request. The stubs and the landing stay.
4. Point the private deck build at the `portfolio-site` repository and stop publishing the deck from
   `apolenkov.github.io`.

## Checks

`node scripts/check-urls.mjs` runs after the renames. Every row lists the expected status and, for a
stub, the expected meta-refresh target. Deep old rows expect the custom 404 page and match the same
prefix mapping locally before the request. The script fails on the first mismatch and prints the
response body excerpt.

## Rollback

Revert this pull request. Before the renames, the old project sites still serve their pages and the deck
returns to the root. After the renames, revert the renames first, then this pull request.

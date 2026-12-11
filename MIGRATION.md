# Transfer plan: portfolio-site, ai-pdlc-learning-site, onec-ai-guide-site

This change prepares the public sites before the coordinator renames the repositories. Nothing in this
repository is renamed on GitHub by this pull request.

## Target

```text
apolenkov.github.io/                    landing with three cards (this repository)
├── /portfolio-site/                    new repository portfolio-site: deck and open article
├── /ai-pdlc-learning-site/             ai-pdlc-learning renamed to ai-pdlc-learning-site
├── /onec-ai-guide-site/                onec-ai-guide renamed to onec-ai-guide-site
├── /open-source/                       stub -> /portfolio-site/open-source/
├── /ai-pdlc-learning/                  stub -> /ai-pdlc-learning-site/
└── /onec-ai-guide/                     stub -> /onec-ai-guide-site/
```

GitHub redirects repository URLs after a rename, but it does not redirect GitHub Pages sites. The three
stubs keep the old page addresses alive: each one answers HTTP 200 with a meta refresh and a canonical
link to its new address.

## What this pull request contains

1. The root `index.html` becomes a public landing with cards to the three sites.
2. `portfolio-site/` holds the complete files of the future repository: the StatiCrypt deck, the open
   article with its new canonical address, the demo image, `.nojekyll` and a README. The same files are
   served at `/portfolio-site/` until the new repository takes the path over.
3. `open-source/index.html`, `ai-pdlc-learning/index.html` and `onec-ai-guide/index.html` are redirect
   stubs with a `noindex` meta tag.
4. `robots.txt` opens the landing and both new project sites, allows the article under
   `/portfolio-site/open-source/`, and keeps the deck at `/portfolio-site/` closed to crawlers.
5. `scripts/check-urls.mjs` lists every old and new address with the expected HTTP code, the expected
   redirect target and a page marker.

## Merge order

The course and the guide publish their absolute base path, and the stub folders use the old project-site
paths, so the renames come first:

1. Merge the base-path pull requests in `ai-pdlc-learning` and `onec-ai-guide`.
2. Rename `ai-pdlc-learning` to `ai-pdlc-learning-site` and `onec-ai-guide` to `onec-ai-guide-site`
   immediately after. GitHub Pages moves to the new project paths.
3. Merge this pull request. The landing starts pointing at the new paths and the stubs cover the old
   ones.

Do not merge this pull request before the renames: the `ai-pdlc-learning/` and `onec-ai-guide/` folders
use the paths that the old project sites still own, and GitHub does not document which side wins a
collision. After the renames those paths are free and the stubs answer.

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
stub, the expected meta-refresh target. The script fails on the first mismatch and prints the response
body excerpt.

## Rollback

Revert this pull request. Before the renames, the old project sites still serve their pages and the deck
returns to the root. After the renames, revert the renames first, then this pull request.

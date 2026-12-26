#!/usr/bin/env node
// The two redirect stubs are one template and two records. GitHub Pages serves the committed pages, so
// the build runs by hand after the template or a record changes:
//
//   npm run build:stubs
//
// scripts/build-stubs.test.ts compares the committed pages with what this file builds, so a hand edit
// of a stub fails the same suite that checks every other published file.
import { writeFileSync } from "node:fs";

/** The target and the reader-visible strings one stub page does not share with the other. */
export interface Stub {
  /** The committed page, relative to the repository root. */
  readonly file: string;
  /** The page title, repeated as the only heading. */
  readonly heading: string;
  /** What moved, opening the sentence that says where it now lives. */
  readonly moved: string;
  /** The new address: meta refresh, canonical link and anchor share it. */
  readonly target: string;
  /** The address as a reader should type it; the guide adds its language note here. */
  readonly linkText: string;
}

/** The two moved sites; scripts/check-site.test.ts keeps the pages and the address table in step. */
export const redirectStubs: readonly Stub[] = [
  {
    file: "ai-pdlc-learning/index.html",
    heading: "The course has moved",
    moved: "The course",
    target: "https://apolenkov.github.io/ai-pdlc-learning-site/",
    linkText: "apolenkov.github.io/ai-pdlc-learning-site/",
  },
  {
    file: "onec-ai-guide/index.html",
    heading: "The guide has moved",
    moved: "The guide to AI in 1C development",
    target: "https://apolenkov.github.io/onec-ai-guide-site/",
    linkText: "apolenkov.github.io/onec-ai-guide-site/ (in Russian)",
  },
];

/** The one page both stubs share; every `{{name}}` stands for the record's value of that name. */
const template = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url={{target}}">
<link rel="canonical" href="{{target}}">
<title>{{heading}}</title>
<style>
  body {
    box-sizing: border-box;
    margin: 0;
    min-height: 100vh;
    display: grid;
    place-items: center;
    grid-template-columns: minmax(0, 1fr);
    overflow-wrap: anywhere;
    padding: 2rem;
    background: #f4f1e8;
    color: #1f2a24;
    font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
    line-height: 1.5;
  }
  main { max-width: 32rem; }
  a {
    display: inline-flex;
    align-items: center;
    vertical-align: middle;
    min-height: 44px;
    max-width: 100%;
    color: #216650;
  }
  a:focus-visible { outline: 3px solid #216650; outline-offset: 3px; }
</style>
</head>
<body>
<main>
<h1>{{heading}}</h1>
<p>{{moved}} now lives at:<br><a href="{{target}}">{{linkText}}</a></p>
</main>
</body>
</html>
`;

/** The page of one record: the template with every placeholder replaced. */
export const renderStub = (stub: Stub): string =>
  template
    .replaceAll("{{heading}}", stub.heading)
    .replaceAll("{{moved}}", stub.moved)
    .replaceAll("{{target}}", stub.target)
    .replaceAll("{{linkText}}", stub.linkText);

const root = new URL("../", import.meta.url);

if (import.meta.main) {
  for (const stub of redirectStubs) {
    writeFileSync(new URL(stub.file, root), renderStub(stub));
    console.log(`built ${stub.file}`);
  }
}

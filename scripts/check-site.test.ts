// Contract of the published files. Node.js only, no packages: node --test scripts/check-site.test.ts
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { movedUrl } from "../404.js";
import { cardLinkProblems } from "./card-links.ts";
import { addresses } from "./check-urls.ts";
import { payloadProblems, shellDigest } from "./encrypted-shell.ts";

// The login page of the deck as reviewed. A new StatiCrypt template or login text changes it:
// read the diff of the page outside the ciphertext first, then update the value.
const DECK_SHELL_SHA256 = "f69ded2f36dfb5c217b83be92ae582b151d7ec0df63cbe89355c4d04680d0b80";

const root = new URL("../", import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, root), "utf8");

const cards = addresses.find(({ path }) => path === "/")?.links ?? [];
const stubs = addresses.flatMap(({ path, refresh }) =>
  refresh === undefined ? [] : [{ path, target: refresh }],
);

const escaped = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test("the landing is public, indexable and links exactly the three sites", () => {
  const page = read("index.html");
  assert.match(page, /<html lang="en">/);
  assert.match(page, /<link rel="canonical" href="https:\/\/apolenkov\.github\.io\/">/);
  assert.doesNotMatch(page, /noindex|staticrypt|http-equiv="refresh"/i);
  assert.equal(cards.length, 3);
  assert.deepEqual(cardLinkProblems(page, cards), []);
  // The landing loads nothing from outside and needs no script.
  assert.doesNotMatch(page, /\ssrc="(https?:)?\/\//i);
  assert.doesNotMatch(page, /<script\b/i);
});

test("the landing has a local icon and a complete social preview", () => {
  const page = read("index.html");
  assert.match(page, /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/);
  assert.match(page, /<meta property="og:title" content="Alexander Polenkov\. Sites">/);
  assert.match(page, /<meta property="og:type" content="website">/);
  assert.match(page, /<meta property="og:url" content="https:\/\/apolenkov\.github\.io\/">/);
  assert.match(page, /<meta property="og:description" content="[^"]+">/);
  assert.match(
    page,
    /<meta property="og:image" content="https:\/\/apolenkov\.github\.io\/social-preview\.png">/,
  );
  assert.match(page, /<meta property="og:image:alt" content="[^"]+">/);
  assert.match(read("favicon.svg"), /<svg[^>]+viewBox="0 0 64 64"/);
  const preview = readFileSync(new URL("social-preview.png", root));
  assert.equal(preview.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(preview.toString("ascii", 12, 16), "IHDR");
  assert.equal(preview.readUInt32BE(16), 1200);
  assert.equal(preview.readUInt32BE(20), 630);
});

test("the visible cards have no hidden or inert ancestor", () => {
  const page = read("index.html");
  const controls = [
    page,
    page.replace('<main class="page">', '<main class="page" data-note="hidden inert">'),
    page.replace('<main class="page">', '<main class="page" data-note=hidden>'),
    page.replace("<footer>", "<footer hidden>"),
    page.replace('<span class="card__number">', '<span class="card__number" hidden>'),
    page.replace('<main class="page">', '<!-- <main hidden inert> --><main class="page">'),
  ];
  for (const visible of controls) assert.deepEqual(cardLinkProblems(visible, cards), []);
  const unavailable = [
    page.replace('<main class="page">', '<main class="page" hidden>'),
    page.replace('<main class="page">', '<main class="page" HIDDEN = "until-found">'),
    page.replace("<body>", '<body inert="">'),
    page.replace('<html lang="en">', '<html lang="en" InErT>'),
    page.replace('<p class="card__more">', '<p class="card__more" hidden="false">'),
    page.replace('<p class="card__more">', '<p class="card__more" inert>'),
    page
      .replace('<ul class="cards">', '<template><ul class="cards">')
      .replace("</ul>", "</ul></template>"),
  ];
  for (const changed of unavailable) {
    assert.notEqual(changed, page);
    assert.ok(cardLinkProblems(changed, cards).includes("missing card link /portfolio-site/"));
  }
});

test("the profile deck is published only as StatiCrypt ciphertext with noindex", () => {
  const page = read("portfolio-site/index.html");
  assert.match(page, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(page, /<form id="staticrypt-form"/);
  assert.match(page, /"staticryptEncryptedMsgUniqueVariableName":"[0-9a-f]{1000,}"/);
  assert.deepEqual(payloadProblems(page), []);
});

test("the deck holds nothing besides the reviewed login page and its ciphertext", () => {
  assert.equal(shellDigest(read("portfolio-site/index.html")), DECK_SHELL_SHA256);
});

test("a new build keeps the digest of the login page, added plain text does not", () => {
  const page = read("portfolio-site/index.html");
  const rebuilt = page
    .replace(/[0-9a-f]{1000,}/, "ab".repeat(600))
    .replace(/("staticryptSaltUniqueVariableName":")[0-9a-f]+/, `$1${"0".repeat(32)}`);
  assert.notEqual(rebuilt, page);
  assert.equal(shellDigest(rebuilt), DECK_SHELL_SHA256);

  const form = '<form id="staticrypt-form"';
  const leaks = [
    page.replace(form, `<p>Plain slide text</p>${form}`),
    page.replace(form, `<!-- Plain slide text -->${form}`),
    page.replace("const templateError", 'const notes = "Plain slide text", templateError'),
    `${page}<p>Plain slide text</p>`,
  ];
  for (const leak of leaks) {
    assert.notEqual(leak, page);
    assert.notEqual(shellDigest(leak), DECK_SHELL_SHA256);
  }
});

test("ciphertext must be a single lowercase hex field with whole encrypted blocks", () => {
  const page = read("portfolio-site/index.html");
  const field = /("staticryptEncryptedMsgUniqueVariableName":")[0-9a-f]+"/;
  const valid = page.replace(field, `$1${"ab".repeat(608)}"`);
  assert.deepEqual(payloadProblems(valid), []);
  for (const value of ["a".repeat(1001), "ab".repeat(600), "ab".repeat(16), "gg".repeat(608), ""]) {
    const damaged = page.replace(field, `$1${value}"`);
    assert.deepEqual(payloadProblems(damaged), [
      "missing or malformed block-aligned StatiCrypt ciphertext",
    ]);
  }
  assert.deepEqual(payloadProblems(`${page}"staticryptEncryptedMsgUniqueVariableName":"aa"`), [
    "missing or malformed block-aligned StatiCrypt ciphertext",
  ]);
});

test("salt must be a single 16-byte hex field", () => {
  const page = read("portfolio-site/index.html");
  const field = /("staticryptSaltUniqueVariableName":")[0-9a-f]+"/;
  assert.deepEqual(payloadProblems(page.replace(field, `$1${"ab".repeat(16)}"`)), []);
  const broken = ["f".repeat(31), "ab".repeat(17), "zz".repeat(16), ""];
  for (const value of broken) {
    assert.deepEqual(payloadProblems(page.replace(field, `$1${value}"`)), [
      "missing or malformed StatiCrypt salt",
    ]);
  }
  assert.deepEqual(payloadProblems(`${page}"staticryptSaltUniqueVariableName":"aa"`), [
    "missing or malformed StatiCrypt salt",
  ]);
});

test("robots.txt allows crawling so search engines can read the deck's noindex meta tag", () => {
  // Blocking /portfolio-site/ in robots.txt prevents crawlers from seeing its noindex meta tag.
  // The whole file is compared: any new rule, crawler or wildcard has to be stated here as well.
  assert.deepEqual(read("robots.txt").trimEnd().split("\n"), ["User-agent: *", "Allow: /"]);
});

test("the portfolio card states access by invitation without a dead-end contact prompt", () => {
  const page = read("index.html");
  const portfolioCard = [...page.matchAll(/<li class="card">[\s\S]*?<\/li>/g)].find((card) =>
    card[0].includes("/portfolio-site/"),
  );
  assert.ok(portfolioCard, "the landing no longer links to the portfolio deck");
  assert.match(portfolioCard[0], /by invitation/i);
  assert.doesNotMatch(portfolioCard[0], /ask\b/i);
  assert.match(
    page,
    /<footer>[\s\S]*?<a href="https:\/\/github\.com\/apolenkov">GitHub<\/a>[\s\S]*?<\/footer>/,
  );
});

test("every old address is a noindex redirect stub with a canonical link and a readable fallback", () => {
  assert.equal(stubs.length, 2);
  for (const { path, target } of stubs) {
    const file = `${path.slice(1)}index.html`;
    const page = read(file);
    // The stub and the 404 page send the same old address to the same place.
    assert.equal(movedUrl(path), new URL(target).pathname, file);
    const url = escaped(target);
    assert.match(page, new RegExp(`<meta http-equiv="refresh" content="0; url=${url}">`), file);
    assert.match(page, new RegExp(`<link rel="canonical" href="${url}">`), file);
    assert.match(page, /<meta name="robots" content="noindex">/, file);
    assert.match(page, new RegExp(`<a href="${url}">`), file);
    assert.doesNotMatch(page, /<script\b/i, file);
  }
});

test("the 404 page loads the redirect module and links the new sites as a fallback", () => {
  const page = read("404.html");
  assert.match(page, /<meta name="robots" content="noindex">/);
  assert.match(page, /<script type="module" src="\/404\.js"><\/script>/);
  assert.match(page, /<a href="\/ai-pdlc-learning-site\/" data-moved="course">/);
  assert.match(page, /data-moved="guide"/);
  assert.match(page, /<a href="\/">home page<\/a>/);
});

test("every reader-visible link to the 1C guide says it is in Russian", () => {
  // A visitor who reads no Russian must see the warning before clicking or copying a path.
  // Meta refresh and canonical lines are not reader-visible, so only README bullets and anchors
  // are checked; the landing states the language in the text of the card holding its link.
  const readmeLines = read("README.md")
    .split("\n")
    .filter((line) => line.includes("/onec-ai-guide"));
  assert.equal(readmeLines.length, 2, "README no longer names both guide paths");
  for (const line of readmeLines) assert.match(line, /in Russian/i);
  for (const file of ["404.html", "onec-ai-guide/index.html"]) {
    const links = [...read(file).matchAll(/<a\b[^>]*onec-ai-guide[^>]*>([^<]*)<\/a>/g)];
    assert.equal(links.length, 1, file);
    assert.match(links[0]?.[1] ?? "", /\(in Russian\)$/, `${file} link text`);
  }
  const guideCard = [...read("index.html").matchAll(/<li class="card">[\s\S]*?<\/li>/g)].find(
    (card) => card[0].includes("/onec-ai-guide-site/"),
  );
  assert.ok(guideCard, "the landing no longer links to the guide");
  assert.match(guideCard[0], /in Russian/i);
});

test("nothing points at the removed open-source article", () => {
  // The article and its redirect stub were dropped from the site; a link or a file back would undo that.
  for (const file of ["index.html", "404.html", "404.js", "robots.txt"]) {
    assert.doesNotMatch(read(file), /open-source/, file);
  }
  for (const gone of ["open-source", "portfolio-site/open-source"]) {
    assert.equal(existsSync(new URL(`${gone}/index.html`, root)), false, gone);
  }
});

// Language guard: a visitor reads English everywhere. The walk below replaces `git ls-files`:
// the shared standard forbids child_process, so the test lists the tree itself and skips
// only what never holds project text.
const GUARD_SKIP = new Set([".cache", ".git", "node_modules"]);
const TEXT_FILE = /\.(?:css|html|js|json|md|mjs|mts|svg|toml|ts|txt|yml|yaml)$/i;
const CYRILLIC = /\p{Script=Cyrillic}/u;

const textFilesBelow = (dir: string): string[] =>
  readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      return GUARD_SKIP.has(entry.name) ? [] : textFilesBelow(`${dir}${entry.name}/`);
    }
    return TEXT_FILE.test(entry.name) ? [`${dir}${entry.name}`] : [];
  });

test("the repository text files carry no Russian letters", () => {
  // The Russian word for "example", built from code points so this file itself stays clean:
  // a file with a Russian string fails the loop below, which is exactly what the guard is for.
  const russian = String.fromCodePoint(0x041f, 0x0440, 0x0438, 0x043c, 0x0435, 0x0440);
  assert.match(russian, CYRILLIC);
  const files = textFilesBelow("");
  assert.ok(files.length > 20, "the language guard found no files to read");
  for (const file of files) assert.doesNotMatch(read(file), CYRILLIC, file);
});

test("every local file named in README exists", () => {
  // A link with a scheme or a bare anchor is not a file; an anchor on a file is cut off.
  const targets = [...read("README.md").matchAll(/\]\((?![a-z][a-z+.-]*:|#)([^)\s#?]+)/gi)].map(
    (match) => match[1] ?? "",
  );
  assert.ok(targets.length > 0, "README names no local file");
  for (const target of targets) assert.ok(existsSync(new URL(target, root)), `missing ${target}`);
});

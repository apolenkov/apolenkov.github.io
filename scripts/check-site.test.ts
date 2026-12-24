// Contract of the published files. Node.js only, no packages: node --test scripts/check-site.test.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { movedUrl } from "../404.js";
import { addresses } from "./check-urls.ts";
import { shellDigest } from "./encrypted-shell.ts";

// The login page of the deck as reviewed. A new StatiCrypt template or login text changes it:
// read the diff of the page outside the ciphertext first, then update the value.
const DECK_SHELL_SHA256 = "a5bfcb6b09550b75e9082a1c91ad4247630d0c312f7d455a224a49f97b533221";

const root = new URL("../", import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, root), "utf8");

const cards = addresses.find(({ path }) => path === "/")?.links ?? [];
const stubs = addresses.flatMap(({ path, refresh }) =>
  refresh === undefined ? [] : [{ path, target: refresh }],
);

const escaped = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test("the landing is public, indexable and links exactly the three sites", () => {
  const page = read("index.html");
  assert.match(page, /<html lang="ru">/);
  assert.match(page, /<link rel="canonical" href="https:\/\/apolenkov\.github\.io\/">/);
  assert.doesNotMatch(page, /noindex|staticrypt|http-equiv="refresh"/i);
  assert.equal(cards.length, 3);
  for (const href of cards) assert.match(page, new RegExp(`<a\\b[^>]*\\bhref="${escaped(href)}"`));
  assert.match(page, /<a\b[^>]*\bhref="\/portfolio-site\/open-source\/"/);
  // The landing loads nothing from outside and needs no script.
  assert.doesNotMatch(page, /\ssrc="(https?:)?\/\//i);
  assert.doesNotMatch(page, /<script\b/i);
});

test("the profile deck is published only as StatiCrypt ciphertext with noindex", () => {
  const page = read("portfolio-site/index.html");
  assert.match(page, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(page, /<form id="staticrypt-form"/);
  assert.match(page, /"staticryptEncryptedMsgUniqueVariableName":"[0-9a-f]{1000,}"/);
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

test("robots.txt closes only the deck and keeps the article in it open", () => {
  // The whole file is compared: any new rule, crawler or wildcard has to be stated here as well.
  assert.deepEqual(read("robots.txt").trimEnd().split("\n"), [
    "User-agent: *",
    "Allow: /",
    "Allow: /portfolio-site/open-source/",
    "Disallow: /portfolio-site/",
  ]);
});

test("every old address is a noindex redirect stub with a canonical link and a readable fallback", () => {
  assert.equal(stubs.length, 3);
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
  assert.match(page, /<a href="\/ai-pdlc-learning-site\/ru\/" data-moved="course">/);
  assert.match(page, /data-moved="guide"/);
  assert.match(page, /<a href="\/">лендинг<\/a>/);
});

test("the open article is indexable, loads nothing from outside and has no plain HTTP link", () => {
  const page = read("portfolio-site/open-source/index.html");
  assert.doesNotMatch(page, /<meta\b[^>]*noindex/i);
  assert.match(page, /<html lang="ru">/);
  assert.match(page, /<title>[^<]+<\/title>/);
  assert.match(
    page,
    /<link rel="canonical" href="https:\/\/apolenkov\.github\.io\/portfolio-site\/open-source\/">/,
  );
  // The browser enforces the policy, so every source in it must be local to the page.
  const policy = /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(page)?.[1] ?? "";
  assert.match(policy, /^default-src 'none'(;|$)/);
  for (const directive of policy.split(";")) {
    const sources = directive.trim().split(/\s+/).slice(1);
    for (const source of sources) assert.match(source, /^('none'|'self'|'unsafe-inline'|data:)$/);
  }
  // The policy would block an outside file and leave a broken picture on the page.
  assert.doesNotMatch(page, /\ssrc="(https?:)?\/\//i);
  const links = [...page.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((match) => match[1] ?? "");
  assert.ok(links.length > 0, "the article has no links");
  for (const link of links) assert.doesNotMatch(link, /^(http:|\/\/)/i);
});

test("every local file named in README exists", () => {
  // A link with a scheme or a bare anchor is not a file; an anchor on a file is cut off.
  const targets = [...read("README.md").matchAll(/\]\((?![a-z][a-z+.-]*:|#)([^)\s#?]+)/gi)].map(
    (match) => match[1] ?? "",
  );
  assert.ok(targets.length > 0, "README names no local file");
  for (const target of targets) assert.ok(existsSync(new URL(target, root)), `missing ${target}`);
});

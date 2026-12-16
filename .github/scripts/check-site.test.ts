// Contract of the published files. Node.js only, no packages: node --test .github/scripts/check-site.test.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { movedUrl } from "../../404.js";

const root = new URL("../../", import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, root), "utf8");

const cards = ["/portfolio-site/", "/ai-pdlc-learning-site/", "/onec-ai-guide-site/"];
const redirects = new Map([
  ["open-source/index.html", "https://apolenkov.github.io/portfolio-site/open-source/"],
  ["ai-pdlc-learning/index.html", "https://apolenkov.github.io/ai-pdlc-learning-site/"],
  ["onec-ai-guide/index.html", "https://apolenkov.github.io/onec-ai-guide-site/"],
]);

interface Rule {
  allow: boolean;
  path: string;
}

interface ParsedLine {
  name: string;
  value: string;
}

const parseLine = (line: string): ParsedLine => {
  const [field = "", ...rest] = line.replace(/#.*/, "").split(":");
  return { name: field.trim().toLowerCase(), value: rest.join(":").trim() };
};

/** robots.txt as a map from user agent to its rules. */
function robotsGroups(text: string): Map<string, Rule[]> {
  const groups = new Map<string, Rule[]>();
  let rules: Rule[] = [];
  let inRules = true;

  const applyAgent = (value: string): void => {
    const earlier = groups.get(value) ?? [];
    // Lines in a row share one group; a repeated agent adds to its earlier rules (RFC 9309).
    if (inRules) rules = earlier;
    else rules.push(...earlier);
    inRules = false;
    groups.set(value, rules);
  };

  const applyRuleLine = (field: ParsedLine): void => {
    inRules = true;
    if (field.value) rules.push({ allow: field.name === "allow", path: field.value });
  };

  for (const line of text.split("\n")) {
    const field = parseLine(line);
    if (field.name === "user-agent") applyAgent(field.value);
    else if (field.name === "allow" || field.name === "disallow") applyRuleLine(field);
  }
  return groups;
}

/** Longest matching rule wins, Allow wins a tie (RFC 9309). Wildcards are rejected below. */
function allowed(rules: Rule[], path: string): boolean {
  const [best] = rules
    .filter((rule) => path.startsWith(rule.path))
    .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow));
  return best?.allow ?? true;
}

const escaped = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test("the landing is public, indexable and links exactly the three sites", () => {
  const page = read("index.html");
  assert.match(page, /<html lang="ru">/);
  assert.match(page, /<link rel="canonical" href="https:\/\/apolenkov\.github\.io\/">/);
  assert.doesNotMatch(page, /noindex|staticrypt|http-equiv="refresh"/i);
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

const checkAllowedPaths = (agent: string, rules: Rule[]): void => {
  for (const path of cards.slice(1)) {
    assert.equal(allowed(rules, path), true, `${agent} may not read ${path}`);
  }
  for (const path of ["/ai-pdlc-learning/", "/onec-ai-guide/", "/open-source/"]) {
    assert.equal(allowed(rules, path), true, `${agent} may not read the redirect at ${path}`);
  }
};

const checkAgentRules = (agent: string, rules: Rule[]): void => {
  for (const { path } of rules) assert.doesNotMatch(path, /[*$]/, `wildcard in ${path}`);
  assert.equal(allowed(rules, "/"), true, `${agent} may not read the landing`);
  assert.equal(allowed(rules, "/portfolio-site/"), false, `${agent} may read the deck`);
  assert.equal(allowed(rules, "/portfolio-site/index.html"), false, `${agent} may read the deck`);
  assert.equal(
    allowed(rules, "/portfolio-site/open-source/"),
    true,
    `${agent} may not read the article`,
  );
  checkAllowedPaths(agent, rules);
};

test("robots.txt keeps the deck closed and opens the landing, the article and both new sites", () => {
  const groups = robotsGroups(read("robots.txt"));
  assert.ok(groups.has("*"), "no group for every crawler");
  for (const [agent, rules] of groups) checkAgentRules(agent, rules);
});

test("every old address is a noindex redirect stub with a canonical link and a readable fallback", () => {
  for (const [file, target] of redirects) {
    const page = read(file);
    const url = escaped(target);
    assert.match(page, new RegExp(`<meta http-equiv="refresh" content="0; url=${url}">`), file);
    assert.match(page, new RegExp(`<link rel="canonical" href="${url}">`), file);
    assert.match(page, /<meta name="robots" content="noindex">/, file);
    assert.match(page, new RegExp(`<a href="${url}">`), file);
    assert.doesNotMatch(page, /<script\b/i, file);
  }
});

test("the 404 page keeps deep old paths and sends them to the new sites", () => {
  const page = read("404.html");
  assert.match(page, /<meta name="robots" content="noindex">/);
  assert.match(page, /<script type="module" src="\/404\.js"><\/script>/);
  assert.match(page, /data-moved="course"/);
  assert.match(page, /data-moved="guide"/);
  assert.match(page, /<a href="\/">лендинг<\/a>/);

  assert.equal(movedUrl("/ai-pdlc-learning/ru/"), "/ai-pdlc-learning-site/ru/");
  assert.equal(movedUrl("/ai-pdlc-learning"), "/ai-pdlc-learning-site");
  assert.equal(
    movedUrl("/ai-pdlc-learning/en/language-switch.css"),
    "/ai-pdlc-learning-site/en/language-switch.css",
  );
  assert.equal(movedUrl("/onec-ai-guide/practice.html"), "/onec-ai-guide-site/practice.html");
  assert.equal(movedUrl("/onec-ai-guide/docs/tools.html"), "/onec-ai-guide-site/docs/tools.html");
  assert.equal(movedUrl("/open-source/"), "/portfolio-site/open-source/");
  assert.equal(
    movedUrl("/open-source", "?plain=1", "#первая-часть"),
    "/portfolio-site/open-source?plain=1#первая-часть",
  );
  assert.equal(movedUrl("/ai-pdlc-learning-site/ru/"), null);
  assert.equal(movedUrl("/ai-pdlc-learning-notes/"), null);
  assert.equal(movedUrl("/unknown/"), null);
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

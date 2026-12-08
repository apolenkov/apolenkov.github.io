// Contract of the published files. Node.js only, no packages: node --test .github/scripts/check-site.test.ts
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../../', import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, root), 'utf8');

const openPaths = ['/open-source/', '/ai-pdlc-learning/'];

type Rule = { allow: boolean; path: string };

/** robots.txt as a map from user agent to its rules. */
function robotsGroups(text: string): Map<string, Rule[]> {
  const groups = new Map<string, Rule[]>();
  let rules: Rule[] = [];
  let inRules = true;
  for (const line of text.split('\n')) {
    const [field = '', ...rest] = line.replace(/#.*/, '').split(':');
    const name = field.trim().toLowerCase();
    const value = rest.join(':').trim();
    if (name === 'user-agent') {
      if (inRules) rules = [];
      inRules = false;
      groups.set(value, rules);
    } else if (name === 'allow' || name === 'disallow') {
      inRules = true;
      if (value) rules.push({ allow: name === 'allow', path: value });
    }
  }
  return groups;
}

/** Longest matching rule wins, Allow wins a tie (RFC 9309). The file uses no wildcards. */
function allowed(rules: Rule[], path: string): boolean {
  const [best] = rules
    .filter((rule) => path.startsWith(rule.path))
    .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow));
  return best?.allow ?? true;
}

test('the deck is published only as StatiCrypt ciphertext with noindex', () => {
  const page = read('index.html');
  assert.match(page, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(page, /<form id="staticrypt-form"/);
  assert.match(page, /"staticryptEncryptedMsgUniqueVariableName":"[0-9a-f]{1000,}"/);
});

test('robots.txt keeps the deck closed and the two public pages open', () => {
  const groups = robotsGroups(read('robots.txt'));
  assert.ok(groups.has('*'), 'no group for every crawler');
  for (const [agent, rules] of groups) {
    for (const path of ['/', '/index.html']) {
      assert.equal(allowed(rules, path), false, `${agent} may read ${path}`);
    }
    for (const path of openPaths) {
      assert.equal(allowed(rules, path), true, `${agent} may not read ${path}`);
    }
  }
});

test('the open article is indexable, loads nothing from outside and links over HTTPS', () => {
  const page = read('open-source/index.html');
  assert.doesNotMatch(page, /noindex/);
  assert.match(page, /<html lang="ru">/);
  assert.match(page, /<title>[^<]+<\/title>/);
  assert.match(page, /content="default-src 'none';/);
  assert.doesNotMatch(page, /\ssrc="(https?:)?\/\//);
  assert.doesNotMatch(page, /<link\b[^>]*rel="stylesheet"/);
  const links = [...page.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((match) => match[1] ?? '');
  assert.ok(links.length > 0, 'the article has no links');
  for (const link of links) assert.match(link, /^(https:\/\/|#)/);
});

test('every local file named in README exists', () => {
  const targets = [...read('README.md').matchAll(/\]\((?!https?:|#)([^)\s]+)\)/g)].map(
    (match) => match[1] ?? '',
  );
  assert.ok(targets.length > 0, 'README names no local file');
  for (const target of targets) assert.ok(existsSync(new URL(target, root)), `missing ${target}`);
});

// Unit tests of the 404 redirect module: the moved-path mapping and the browser entry point.
// node --test scripts/redirect.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { movedPath, movedUrl, redirectLocation } from "../404.js";

const locationOf = (
  pathname: string,
  search = "",
  hash = "",
): {
  pathname: string;
  search: string;
  hash: string;
} => ({ pathname, search, hash });

test("movedPath maps exactly the three moved prefixes and keeps the rest", () => {
  assert.equal(movedPath("/ai-pdlc-learning"), "/ai-pdlc-learning-site");
  assert.equal(movedPath("/onec-ai-guide/docs/tools.html"), "/onec-ai-guide-site/docs/tools.html");
  assert.equal(
    movedPath("/ai-pdlc-learning/en/language-switch.css"),
    "/ai-pdlc-learning-site/en/language-switch.css",
  );
  assert.equal(movedPath("/open-source/"), "/portfolio-site/open-source/");
  assert.equal(movedPath("/open-source/img/logo.svg"), "/portfolio-site/open-source/img/logo.svg");
  assert.equal(movedPath("/"), null);
  assert.equal(movedPath("/ai-pdlc-learning-notes/"), null);
  assert.equal(movedPath("/ai-pdlc-learning-site/ru/"), null);
  assert.equal(movedPath("/portfolio-site/open-source/"), null);
});

test("movedUrl keeps the query string and the fragment, and says null for old paths", () => {
  assert.equal(
    movedUrl("/open-source", "?plain=1", "#часть-первая"),
    "/portfolio-site/open-source?plain=1#часть-первая",
  );
  assert.equal(movedUrl("/onec-ai-guide/practice.html"), "/onec-ai-guide-site/practice.html");
  assert.equal(movedUrl("/unknown/", "?a=1"), null);
});

test("redirectLocation replaces the location exactly once for a moved path", () => {
  const seen: string[] = [];
  const target = redirectLocation(locationOf("/ai-pdlc-learning/ru/", "?w=1", "#top"), (next) => {
    seen.push(next);
  });
  assert.equal(target, "/ai-pdlc-learning-site/ru/?w=1#top");
  assert.deepEqual(seen, ["/ai-pdlc-learning-site/ru/?w=1#top"]);
});

test("redirectLocation leaves the browser alone when the path did not move", () => {
  const seen: string[] = [];
  const target = redirectLocation(locationOf("/nowhere/"), (next) => {
    seen.push(next);
  });
  assert.equal(target, null);
  assert.deepEqual(seen, []);
});

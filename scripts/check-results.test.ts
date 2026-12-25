import assert from "node:assert/strict";
import { test } from "node:test";

import { testSummaryProblems } from "./check-results.ts";

const valid = [
  "TAP version 13",
  "1..3",
  "# tests 3",
  "# suites 0",
  "# pass 3",
  "# fail 0",
  "# cancelled 0",
  "# skipped 0",
  "# todo 0",
  "# duration_ms 20",
].join("\n");

test("a complete summary with exactly the expected green tests passes", () => {
  assert.deepEqual(testSummaryProblems(valid, 3), []);
});

test("a reduced, missing or repeated summary cannot pass", () => {
  assert.deepEqual(testSummaryProblems(valid, 4), [
    "tests: expected 4, got 3",
    "pass: expected 4, got 3",
  ]);
  assert.deepEqual(testSummaryProblems(valid.replace("# skipped 0\n", ""), 3), [
    "expected exactly one complete TAP summary",
  ]);
  assert.deepEqual(testSummaryProblems(`${valid}\n${valid}`, 3), [
    "expected exactly one complete TAP summary",
  ]);
});

test("every non-green test result and missing passing test fails the guard", () => {
  for (const label of ["fail", "cancelled", "skipped", "todo"]) {
    const changed = valid.replace("# pass 3", "# pass 2").replace(`# ${label} 0`, `# ${label} 1`);
    assert.deepEqual(testSummaryProblems(changed, 3), [
      "pass: expected 3, got 2",
      `${label}: expected 0, got 1`,
    ]);
  }
});

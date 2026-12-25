// Unit tests of the redirect stub build: every committed page is exactly the template with its record.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { redirectStubs, renderStub } from "./build-stubs.ts";

const root = new URL("../", import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, root), "utf8");

test("the two moved addresses have a record each, in the order of the sites", () => {
  assert.deepEqual(
    redirectStubs.map(({ file }) => file),
    ["ai-pdlc-learning/index.html", "onec-ai-guide/index.html"],
  );
});

test("every committed stub page is exactly the template with its record", () => {
  for (const stub of redirectStubs) {
    assert.equal(read(stub.file), renderStub(stub), stub.file);
  }
});

test("a rendered page carries no placeholder the records cannot fill", () => {
  for (const stub of redirectStubs) {
    assert.doesNotMatch(renderStub(stub), /\{\{/, `${stub.file} placeholder`);
  }
});

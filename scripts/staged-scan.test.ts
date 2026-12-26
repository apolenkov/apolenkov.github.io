import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "..");
const bytes = 18;

for (const setting of ["color.ui", "color.diff", "command", "warning"]) {
  test(`staged scan blocks unsafe results under ${setting}`, () => {
    const cwd = mkdtempSync(join(tmpdir(), "staged-scan-"));
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_"))),
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_SYSTEM: "/dev/null",
    };
    const git = (...args: string[]) => execFileSync("git", args, { cwd, env, stdio: "pipe" });
    const scan = (expected: number, parameters = "") => {
      const result = spawnSync(
        join(root, "node_modules/.bin/lefthook"),
        ["run", "pre-commit", "--job", "secrets", "--no-auto-install"],
        { cwd, env: { ...env, GIT_CONFIG_PARAMETERS: parameters }, encoding: "utf8" },
      );
      assert.equal(result.status, expected);
      return result.stdout + result.stderr;
    };
    try {
      copyFileSync(join(root, "lefthook.yml"), join(cwd, "lefthook.yml"));
      git("init", "-q");
      const file = join(cwd, "example.txt");
      if (setting.startsWith("color.")) git("config", setting, "always");
      if (setting !== "warning") {
        const marker = ["gh", "p_", randomBytes(bytes).toString("hex")].join("");
        writeFileSync(file, `sample=${marker}\n`);
        git("add", ".");
        const output = scan(1, setting === "command" ? "'color.diff=always'" : "");
        assert.ok(output.includes("leaks found:") && !output.includes(marker));
        return;
      }
      writeFileSync(file, "public\n");
      git("add", ".");
      scan(0);
      writeFileSync(join(cwd, ".git/info/attributes"), "!neg text\n");
      assert.ok(scan(1).includes("stderr is not empty"));
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
}

// Node's TAP reporter supplies the counts; the spec reporter remains visible to the reader.
import { readFileSync } from "node:fs";

const EXPECTED_TESTS = 41;
// Match only the final, non-indented summary; test output itself is prefixed with "# ".
const SUMMARY =
  /^# tests (\d+)\r?\n# suites \d+\r?\n# pass (\d+)\r?\n# fail (\d+)\r?\n# cancelled (\d+)\r?\n# skipped (\d+)\r?\n# todo (\d+)$/gm;
const LABELS = ["tests", "pass", "fail", "cancelled", "skipped", "todo"];

export const testSummaryProblems = (report: string, expectedTests: number): string[] => {
  const summaries = [...report.matchAll(SUMMARY)];
  if (summaries.length !== 1) return ["expected exactly one complete TAP summary"];
  const counts = summaries[0]?.slice(1).map(Number) ?? [];
  const expected = [expectedTests, expectedTests, 0, 0, 0, 0];
  return LABELS.flatMap((label, index) =>
    counts[index] === expected[index]
      ? []
      : [`${label}: expected ${String(expected[index])}, got ${String(counts[index])}`],
  );
};

if (import.meta.main) {
  const file = process.argv[2];
  if (file === undefined) throw new Error("Pass the TAP report path");
  const problems = testSummaryProblems(readFileSync(file, "utf8"), EXPECTED_TESTS);
  if (problems.length > 0) throw new Error(problems.join("; "));
  console.log(
    `TAP summary verified: ${EXPECTED_TESTS} passed, no failed, skipped, cancelled or todo tests.`,
  );
}

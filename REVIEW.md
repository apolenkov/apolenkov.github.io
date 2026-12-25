<!-- review-core:start -->

# Review guidelines

Use the review rules from the default branch. Mark a finding `Pre-existing` if the issue was already present in the base revision before the change.

Assign a reviewer in a fresh context, separate from the author. Before merge, a model-authored change is reviewed by a model from a different family.
The reviewer reports findings and the author makes corrections. On a follow-up review, examine the diff since the last reviewed revision.
Allow at most three review rounds. After the third unsuccessful attempt to fix a finding, stop and ask the owner.

Reserve `blocker` and `major` for problems that occur during normal use or an ordinary edit. Deliberately bypassing the project's own tests, such as wrapping a line in `if (false)` or intentionally breaking the code, does not count as a finding. Mention it in at most one line for information.

For each finding, give its severity (`blocker`, `major`, `minor`, or `nit`), `file:line`, the defect, and its impact. Label the evidence as a run or reasoning. End with a verdict.

<!-- project-checks -->

## Project checks

Open the modified HTML page in a local preview. Opening a file directly checks layout only; serve
the repository root as described in [README.md](README.md) to follow local links, and use the published
URLs for the two separate project sites. Follow the changed links and check that referenced local
images and stylesheets load. Review the rendered page at both narrow and desktop widths.

# File maintainability

Use the advisory pull request report to spot files that need a closer look.
Review files with excessive size and record the rationale, owner and follow-up
in the pull request for critical findings. Include a reason when mandatory
register maintenance increases a critical file. Preserve historical evidence
and organize files around responsibilities and reading paths.

The [policy](../scripts/file-maintainability.json)
defines the file roles, thresholds and exclusions. The [starting inventory](../scripts/file-maintainability-baseline.json)
records existing excesses and generated sizes. Git comparison uses the merge base
and follows detected renames. CI reports findings without blocking the pull request.
The job `report` fails only when the report cannot be made.

The checker is an identical copy of the one in [Standards Hub](https://github.com/Irvantri-Standards/standards-hub)
([ADR 0058](adr/0058-shared-file-size-checker.md)). Change it there. To take a new version, update
the copy, its digest and commit in `scripts/shared-checker.mjs`, and the workflow pin in one pull request.

From the repository root, run `python3 scripts/file_maintainability.py --inventory`
for the tracked working files, or `python3 scripts/file_maintainability.py --base origin/main --head HEAD`
to review committed branch changes.

Policy source for the coordinated rollout is H01 v2.1.0 in Standards Design.

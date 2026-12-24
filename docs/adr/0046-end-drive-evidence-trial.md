# 0046. End the Google Drive evidence trial

- **Status:** Accepted
- **Date:** 2026-12-24
- **Effective date:** When the PR introducing this record is squash-merged into `main` by the Repository Owner, or on the Owner's authorization under [0020](0020-agents-merge-on-authorization.md) as amended by 0044.
- **Amends:** [0026](0026-pilot-inspection-scope-assurance-and-evidence-policy.md) `E6` (storage candidate) and `E7` (trial files through day 90). Every other provision stays.
- **Decision:** Follow [`REC-A04-099`](https://github.com/Irvantri-Standards/standards-design/blob/main/05_Records/REC-A04-099_Inspection-Planning-and-Coverage-Method-Decision.md) §2.2 in Standards Design.
  1. **Storage:** Google Drive is not used for future inspection evidence. Sanitized evidence is kept in Git. A row whose evidence cannot be sanitized is `Blocked` unless the Owner has authorized a private store (`G03 §5.6.5`).
  2. **Trial:** The trial in #172 ends after its day-7 check. The day-30 and day-90 checks are not run.
  3. **Pilot 1 evidence stays:** The 48 synthetic files already in the Owner's private Drive remain under the `E7` retention rule. That is at least 15 months from finalization, so until 2028-03-16 or later.
  4. **Trial files stay for now:** Deleting them still needs separate Owner approval.
- **Evidence:** Day 0 and day 7 each matched 6 of 6 hashes. By day 7 the trial folder was in the trash, where Drive deletes files after 30 days, and it had to be restored. The scheduled day-7 check recorded no result, and access met rate limits (#172). Pilot 2 used no Drive files ([Standards Design #280](https://github.com/Irvantri-Standards/standards-design/issues/280)).
- **Limits of the evidence:** Retention beyond day 7 was not tested by hash. This record makes no claim about it.
- **Rationale:** Small, sanitized evidence fits in Git, where it keeps its history. The trial showed handling risks in Drive, and neither pilot showed a need for a new private store.
- **Consequence:** `recovery-exercise.md` will not be run. Finalized Pilot 1 records are unchanged and still describe the storage they used. To undo, supersede this record and run a new trial.
- **Tracking:** #337 and #172; [Standards Design #107](https://github.com/Irvantri-Standards/standards-design/issues/107) and [#359](https://github.com/Irvantri-Standards/standards-design/issues/359)

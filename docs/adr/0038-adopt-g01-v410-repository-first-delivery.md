# 0038. Adopt G01 v4.1.0 repository-first delivery

- **Status:** Accepted
- **Date:** 2026-12-12
- **Amends:** [0037](0037-adopt-g01-v400-progressive-capability.md) by advancing the G01 version pin and adding repository-first delivery.
- **Decision:** Adopt Standards Design G01 v4.1.0 and TPL-G01-05 and TPL-G01-08 (v4.1), pinned to [the upstream release commit](https://github.com/Irvantri-Standards/standards-design/commit/c6fad8befcb8c9d502044b032cbed1fa6b8b8079). Apply §5.5.11 prospectively. Use authorized branch and PR delivery for verified changes, issue or PR delivery for reports and checkpoints, and retrievable references for approved external artifacts. Record the permitted fallback when repository delivery is unavailable.
- **Rationale:** The next contributor can locate the exact deliverable and its evidence without relying on chat history or Owner file transfer.
- **Consequence:** AGENTS.md applies the delivery rule and the static conformance check enforces the new pin. Existing risk, verification, confidentiality, publication and restricted-action controls continue to apply, along with the Pilot 1 scope, roles and evidence rules.
- **Tracking:** [Pageworks #284](https://github.com/Irvantri-Standards/standards-pageworks/issues/284) and [Standards Design #163](https://github.com/Irvantri-Standards/standards-design/issues/163).

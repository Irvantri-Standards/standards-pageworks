# 0017. Keep existing platform credentials

- **Status:** Accepted
- **Date:** 2026-12-05
- **Decision:** AI platforms keep the GitHub credentials they already use. That includes the `gh` CLI sign-in on the Owner's machine, which has `repo` and `workflow` scopes. Per-platform fine-grained tokens (#56) are not planned. This amends [ADR 0016](0016-single-owner-identity.md): its requirement for narrow, expiring per-platform tokens is withdrawn. The rest of 0016 stands.
- **Rationale:** The Owner judged that changed circumstances no longer justify issuing a token per platform and renewing each one every 90 days.
- **Consequence:** A leaked or misused platform credential can reach every repository the Owner's account can, not just this one, and nothing makes it expire. What still holds: secret scanning and push protection, required `verify` and `e2e` checks with no bypass, and only PRs can change `main`. Revisit this if a platform credential is exposed, a new platform is added, or the account gains repositories that need tighter isolation.

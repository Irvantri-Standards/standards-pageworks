# Pilot 1 technical fixture bindings

This follow-up to the [reviewed freeze draft](../pilot1-freeze-draft/README.md) binds
49 cases for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200)
without changing the approved subject or the selected definitions.

- **40 source and command cases** use exact source files from `5370bef` in place of
  the pending technical input marker. These include type contracts, storage re-exports,
  source-only reachability, static checks and live-smoke configuration.
- **Seven install and build cases** use the pinned manifest, the exact shipped icons,
  the build manifest observation and the isolated generated service worker where applicable.
- **Two browser verification cases** use the six reviewed Markdown seeds for T4 and the
  committed synthetic SVG for the T5 keyboard case. The full browser checks belong to
  the formal run.

The [binding register](binding-register.json) identifies the 49 definitions and the 21 new
exact references. The generated service worker input is stored as
[generated-sw.txt](generated-sw.txt). Its bytes match the worker generated from the
approved subject and the previously observed deployed worker. Preserve the independent
review and resolver receipts for these new pins before freeze.

The remaining 303 rows still need fixture or context refinement. The service-worker
cache update check still needs the second isolated build and transition fixture. Formal
dispositions remain Pending.

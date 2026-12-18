# Thudramps Constitution

## Core Principles

### I. Test-First (NON-NEGOTIABLE)

- Tests and type signatures for a behavior MUST be written before its implementation.
- Each new test MUST be observed failing before implementation code is written
  (red → green → refactor).
- Every public API entry point MUST have tests covering its documented behavior and error cases.
- A bug fix MUST include a regression test that fails without the fix.
- Code MUST NOT be merged with failing or skipped tests unless the skip names a tracked issue.

**Rationale**: For a library, the tests are the executable contract consumers depend on.
Writing them first forces the interface to be designed from the caller's side.

### II. Simplicity & YAGNI (NON-NEGOTIABLE)

- Build only what a current spec requires; speculative options, hooks, or abstractions are
  prohibited.
- Prefer the language/platform standard library over third-party dependencies. Each new runtime
  dependency MUST be justified in the plan (what it replaces, its size, maintenance status).
- An abstraction MUST NOT be introduced until at least two concrete call sites need it.
- Any deviation from this principle MUST be recorded in the plan's Complexity Tracking table
  with the simpler alternative that was rejected and why.

**Rationale**: Every public surface and dependency a library ships becomes a long-term
maintenance and compatibility burden for both maintainers and consumers.

### III. Explicit Public Interface

- The public API MUST be explicitly declared (single entry point / export list); anything not
  exported is internal and MAY change without notice.
- If a CLI is provided, it MUST follow text I/O conventions: input via args/stdin, results to
  stdout, diagnostics to stderr, non-zero exit code on failure.
- Every public function, type, and CLI command MUST have usage documentation with at least one
  example.
- Errors MUST be explicit and typed/structured; silent failure or swallowed errors are prohibited.

**Rationale**: A clear boundary between public and internal code makes the library predictable
to use and safe to refactor.

### IV. Semantic Versioning & Breaking Changes

- Releases MUST follow Semantic Versioning (MAJOR.MINOR.PATCH) against the declared public API.
- Any change that alters or removes public behavior is a MAJOR change and MUST include a
  changelog entry with migration notes.
- Deprecations SHOULD precede removals by at least one MINOR release where feasible.
- A changelog entry MUST accompany every release.

**Rationale**: Consumers need to know, from the version number alone, whether an upgrade is safe.

## Technical Constraints

- Runtime: Node.js ≥ 24, ES modules (`"type": "module"`).
- Language: TypeScript executed directly via Node's native type stripping; no build step.
  Only erasable syntax is permitted (no `enum`, `namespace`, or parameter properties), enforced
  by `erasableSyntaxOnly`. Type checking runs via `tsc --noEmit`.
- Testing: `node:test` with `node:assert/strict`, run via `node --test`.
- Distribution: run from the repository or via `npm link`. Publishing to a package registry
  requires adding a compile step first, because Node does not strip types inside
  `node_modules`. That change MUST be planned as its own feature.
- Runtime dependencies are subject to Principle II; dev-only tooling is exempt from the
  justification requirement but SHOULD be kept minimal.

## Development Workflow

- Work proceeds through Spec Kit: specify → (clarify) → plan → tasks → implement.
- Every plan MUST include a Constitution Check gate evaluated before research and re-checked
  after design.
- Tasks MUST order test tasks before the implementation tasks they cover.
- Before merge: all tests pass, type checks pass, public API docs are updated, and a changelog
  entry exists when public behavior changes.
- Reviews MUST verify compliance with Principles I–IV and reject unjustified complexity.

## Governance

- This constitution supersedes other project practices and guidance. Where they conflict, this
  document wins.
- Amendments are made via `/speckit-constitution`, MUST state the rationale, and MUST update the
  version and Last Amended date.
- Versioning of this document:
  - MAJOR: removal or backward-incompatible redefinition of a principle or governance rule.
  - MINOR: new principle or section, or materially expanded guidance.
  - PATCH: clarifications, wording, and typo fixes.
- Compliance is reviewed at each plan's Constitution Check and at code review. Any justified
  exception MUST be recorded in the plan's Complexity Tracking table.

**Version**: 1.1.0 | **Ratified**: 2026-12-18 | **Last Amended**: 2026-12-18

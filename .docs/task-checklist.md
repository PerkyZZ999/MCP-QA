# QAFlow Task Checklist

## Status Legend

- `[ ]` not started
- `[-]` in progress
- `[x]` completed
- `[!]` blocked or deferred

## 1. Project Foundation

- [x] Lock the PRD and technical direction.
- [x] Lock the architecture, tool contract, and implementation plan.
- [x] Decide on Bun as the full JS/TS toolchain.
- [x] Decide on JSON DSL as the canonical contract and TOON as future optional support.
- [x] Scaffold the Bun project structure.
- [x] Create the initial package manifest and scripts.
- [x] Install runtime and development dependencies.
- [x] Add TypeScript configuration.
- [x] Add a Bun-based app build script for standalone HTML output.

## 2. Shared Contracts And Validation

- [x] Create shared TypeScript types for flow definitions.
- [x] Create Zod schemas for flow definition validation.
- [x] Create Zod schemas for app session payloads.
- [x] Create Zod schemas for completed-result retrieval.
- [x] Add normalization helpers for fields, steps, and answers.
- [x] Add domain error types and error codes.

## 3. Server Core

- [x] Create the MCP server factory.
- [x] Register `request_user_input_app`.
- [x] Register `request_user_input_elicitation`.
- [x] Register `get_completed_result`.
- [x] Register the MCP App UI resource.
- [x] Add Bun-friendly server entrypoint.
- [x] Add stdio transport startup.
- [x] Add Streamable HTTP transport startup.
- [x] Add stderr-only server logging.

## 4. Sessions And Results

- [x] Create in-memory session storage.
- [x] Add session creation, lookup, update, and cleanup.
- [x] Add completed-result retention for finalized app submissions.

## 5. MCP Apps Path

- [x] Create the app HTML entrypoint.
- [x] Create the React app bootstrap.
- [x] Create the main app shell.
- [x] Add step rendering.
- [x] Add supported field components.
- [x] Add validation error display.
- [x] Add submit and cancel interactions.
- [x] Add app-to-server submission flow.
- [x] Ensure the UI builds into one standalone HTML file with Bun.

## 6. Native Elicitation Path

- [x] Implement flow-to-elicitation compilation.
- [x] Support single-step elicitation.
- [x] Support multi-step elicitation by sequential prompts.
- [x] Add multiselect elicitation representation.
- [x] Normalize elicitation responses back into QAFlow answer shape.
- [x] Return compatibility errors when a flow cannot be represented safely in elicitation.

## 7. End-To-End Flow Logic

- [x] Implement app `start`, `submit`, and `cancel` handling.
- [x] Implement elicitation `start` handling.
- [x] Add next-step transitions.
- [x] Add final result assembly.
- [x] Add decline handling.
- [x] Add expired-session handling.
- [x] Add completed-result retrieval by `sessionId`.

## 8. Testing And Verification

- [x] Add unit tests for DSL validation.
- [x] Add unit tests for normalization helpers.
- [x] Add unit tests for elicitation compilation.
- [x] Add unit tests for session storage.
- [x] Run `bun test`.
- [x] Run type-checking.
- [x] Run the app build.
- [x] Smoke-test the server startup.

## 9. Production Readiness

- [x] Add sample flow fixtures.
- [x] Tighten error messages.
- [x] Review CSP and embedded app constraints.
- [x] Document local development commands.
- [x] Document MVP limitations clearly.
- [x] Split the public interaction surface into explicit app and elicitation tools.
- [x] Add MIT licensing.
- [x] Add publish-ready package metadata.
- [x] Add CI workflow.
- [x] Add manual publish workflow.

## 10. Progress Notes

- 2026-03-23: Created the execution checklist and started Phase 1 scaffolding.
- 2026-03-23: Added the initial Bun workspace files, source folders, app shell, shared DSL skeleton, and installed dependencies with Bun.
- 2026-03-23: Implemented the first end-to-end QAFlow slice with MCP App registration, in-memory sessions, app-mode submit flow, native elicitation, and initial Bun tests.
- 2026-03-23: Verified the baseline with passing `bun test`, `bun run check`, `bun run build`, and an HTTP startup smoke test.
- 2026-03-24: Added normalization helpers, centralized domain error codes, app-side cancel support, deeper unit test coverage, sample fixtures, and local MVP documentation.
- 2026-03-24: Split the public interaction surface into explicit app and elicitation tools, then added release metadata, MIT licensing, and GitHub Actions workflows.
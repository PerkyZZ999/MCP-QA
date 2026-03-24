# Implementation Plan

## Phase 0: Documentation And Contracts

Goal: lock product scope and the public tool contract.

Deliverables:

- PRD
- technical specification
- architecture overview
- tool contract
- phased implementation plan

## Phase 1: Project Scaffolding

Goal: create a runnable Bun + TypeScript workspace.

Tasks:

- initialize `package.json`
- install Bun-managed dependencies
- configure TypeScript
- configure Bun standalone HTML build for the embedded MCP App
- create server and app entry points
- add linting and test scaffolding

## Phase 2: Shared Contracts And Validation

Goal: define the DSL and server-side validation rules.

Tasks:

- implement shared TypeScript types
- implement Zod schemas for flow definitions
- implement Zod schemas for app and retrieval payloads
- add normalization helpers

## Phase 3: Server Core

Goal: expose the public MCP tools and session model.

Tasks:

- create the MCP server instance
- register `request_user_input_app`
- register `request_user_input_elicitation`
- register `get_completed_result`
- register the UI resource
- add session creation, TTL cleanup, and completed-result retention

## Phase 4: MCP Apps UI

Goal: deliver the richer embedded UI path.

Tasks:

- build the React app shell
- render supported fields
- show progress, validation messages, and submit state
- wire the app bridge to submit step answers

## Phase 5: Native Elicitation Tool

Goal: support the same flow model through explicit elicitation.

Tasks:

- compile single-step flows into elicitation schema
- compile multi-step flows into sequential elicitation requests
- map multiselect to primitive elicitation-safe fields
- normalize accepted values back into QAFlow answer shape

## Phase 6: Completion And Retrieval

Goal: support full step progression and post-submit answer retrieval.

Tasks:

- implement next-step transitions
- merge partial answers across steps
- return final normalized responses
- handle cancel, decline, and expired sessions
- expose completed-result lookup by `sessionId`

## Phase 7: Testing And Release Readiness

Goal: validate the contract and make the package publishable.

Tasks:

- add unit tests for DSL validation, elicitation compilation, normalization, and storage
- run build, lint, and tests under Bun
- add CI and publish workflows
- add license and package metadata

## Risks To Watch

- Host support for MCP Apps may vary by VS Code release channel.
- Native elicitation is constrained by the spec's flat primitive schema model.
- Multi-step flows require careful session handling even without persistence.
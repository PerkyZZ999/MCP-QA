# PRD: QAFlow MCP Server

## 1. Product Overview
QAFlow is an MCP server for GitHub Copilot in VS Code that lets an agent request structured user input through forms instead of long chat back-and-forth.

The product has two UX paths:

- Preferred path: a custom MCP App renders an interactive form UI inside the host.
- Fallback path: native MCP form elicitation is used when the host does not support MCP Apps.

The server exposes one primary agent-facing tool so the model pays a small, stable context cost even as the form system grows.

## 2. Problem Statement
Text-only clarification loops are slow, ambiguous, and token-expensive. Agents often need a small amount of structured input from the user, but current chat interactions force the model to collect it through repeated natural-language questions.

QAFlow solves this by letting the agent ask for a form definition once and receive validated JSON back.

## 3. Goals
- Efficiency: reduce token usage and conversational churn by collecting structured input in one focused interaction.
- Type safety: validate both the requested form definition and the submitted user response.
- Progressive enhancement: deliver rich custom UI when available and degrade gracefully to MCP-native elicitation when necessary.
- Low model overhead: keep the agent-facing surface area intentionally small.
- Extensibility: allow new field types and richer workflows to be added without changing the core tool shape.

## 4. Non-Goals For MVP
- Sensitive secret collection such as passwords, API keys, or tokens.
- Persistent storage of responses on the server.
- Conditional field visibility or branching logic inside a single form definition.
- Arbitrary nested schemas.
- Long-running disconnected workflows.

## 5. Primary Users
- End users interacting with GitHub Copilot in VS Code.
- AI agents that need structured clarification from the user.
- Developers building MCP-based workflows that need reusable question-and-answer UI.

## 6. User Stories
- As a user, I want to answer questions with dropdowns, checkboxes, and text inputs so I do not have to explain everything in free-form chat.
- As a user, I want multi-step flows when the requested information is too large for one screen.
- As an AI agent, I want to request one structured interaction and receive a clean JSON result.
- As an AI agent, I want the same tool to work whether the host supports custom MCP Apps or only native elicitation.
- As a developer, I want to describe forms with a simple versioned DSL instead of raw UI code.

## 7. Product Decisions Locked In
- Target host for v1 is GitHub Copilot in VS Code.
- The server will support both MCP Apps and native elicitation fallback.
- The implementation will prefer the official MCP TypeScript SDK plus MCP Apps extension support.
- The server will expose one generic agent-facing tool.
- The tool input will use a versioned JSON DSL compiled by the server.
- The project will use Bun for package management, runtime, testing, and app bundling.
- TOON is considered a valid future compact encoding, but not the canonical MCP tool input format for v1.
- MVP field types are text, textarea, select, multiselect, checkbox, and number.
- MVP supports both single-step and multi-step flows.
- Responses are ephemeral and returned to the agent only.

## 8. MVP Scope
The MVP must support:

- Starting a form flow from one generic tool call.
- Rendering a custom app UI inside compatible hosts.
- Falling back to native elicitation when rich UI is unavailable.
- Validating form definitions and responses with Zod.
- Returning a final normalized JSON result to the agent.
- Handling user cancel and decline actions cleanly.

## 9. Success Criteria
- An agent can collect structured user input with one primary tool call.
- In MCP Apps-capable hosts, the user sees a rich form UI rendered inline.
- In non-app hosts, the same request still completes through elicitation when the flow can be represented safely.
- The returned JSON is validated, normalized, and predictable.
- Multi-step flows work in the custom app experience.

## 10. Open Items Deferred Beyond MVP
- File upload fields.
- Date and time pickers.
- Conditional logic.
- Persisted drafts and resumable flows.
- Code Mode-style execution or API-search helpers.
# Architecture Overview

## 1. System Summary

QAFlow is an MCP server with two explicit interaction paths:

- an embedded MCP Apps experience through `request_user_input_app`
- a native elicitation experience through `request_user_input_elicitation`

Completed app submissions can be read back through `get_completed_result`.

The system is split into a protocol layer, a flow compiler, a session layer, and a UI layer.

## 2. Main Components

### 2.1 MCP server core

Responsibilities:

- register `request_user_input_app`
- register `request_user_input_elicitation`
- register `get_completed_result`
- register the `ui://` app resource
- orchestrate flow start, step progression, submission, and final response

### 2.2 Flow compiler

Responsibilities:

- validate and normalize the QAFlow DSL
- transform DSL fields into UI-ready view models
- transform supported fields into elicitation-compatible schemas
- expand multiselect fields into primitive boolean sets when needed for elicitation

### 2.3 Session store

Responsibilities:

- create ephemeral app sessions
- track partial answers and current step
- enforce TTL and cleanup
- retain completed app results briefly for retrieval

The MVP store is in-memory only.

### 2.4 Embedded app UI

Responsibilities:

- render steps, fields, validation messages, and progress
- submit step responses back through the MCP bridge
- handle cancel and completion states
- build to one standalone HTML artifact using Bun so the UI resource stays self-contained

## 3. Interaction Modes

### 3.1 MCP Apps mode

Lifecycle:

1. `request_user_input_app` is invoked with `action: "start"`.
2. The host sees `_meta.ui.resourceUri` and reads the `ui://` resource.
3. The host renders the view.
4. The view initializes through the MCP Apps bridge.
5. The user interacts with the form.
6. The view submits through `request_user_input_app` with `action: "submit"` or `action: "cancel"`.
7. The server returns either next-step state or final results.

### 3.2 Native elicitation mode

Lifecycle:

1. `request_user_input_elicitation` is invoked with `action: "start"`.
2. The server compiles the current step into a flat primitive schema.
3. The server elicits user input.
4. Accepted data is normalized into QAFlow answer format.
5. If more steps remain, the server asks again.
6. Final answers are returned to the agent.

## 4. Capability Matrix

| Capability | MCP Apps Mode | Native Elicitation Mode |
| --- | --- | --- |
| Single-step flow | Yes | Yes |
| Multi-step flow | Yes | Yes, as repeated elicitation steps |
| Text | Yes | Yes |
| Textarea | Yes | Yes, as string input |
| Number | Yes | Yes |
| Checkbox | Yes | Yes |
| Select | Yes | Yes |
| Multiselect | Yes | Limited, compiled to booleans |
| Custom styling | Yes | No |
| Inline validation UX | Yes | Minimal |

## 5. Public Contract Boundary

The public contract is the QAFlow DSL plus the three public tool names.

Internal concerns stay behind that boundary:

- UI rendering details
- session mechanics
- elicitation compilation
- validation internals

## 6. Error Handling Model

### Validation failures

- Reject malformed flow definitions early.
- Return field-level submission errors to the app view.

### Capability mismatch

- If the app tool is used in a host that cannot render MCP Apps, return a structured error.
- If elicitation compilation is impossible, return a text response explaining the limitation.

### Session expiration

- Return a specific expired-session error code.
- Ask the agent to restart the flow.
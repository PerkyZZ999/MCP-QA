# Tool Contract

## 1. Public Tools

QAFlow exposes three public tools:

- `request_user_input_app`
- `request_user_input_elicitation`
- `get_completed_result`

`request_user_input_app` owns the embedded app session lifecycle.

`request_user_input_elicitation` drives the same flow model through native MCP elicitation.

`get_completed_result` retrieves the exact finalized answers from a previously completed app session.

## 2. Design Goals

- Keep the tool surface explicit and predictable.
- Make the flow format easy for an LLM to author.
- Support both single-step and multi-step flows.
- Reuse the same versioned flow DSL across both interaction modes.

## 3. Request Shapes

### 3.1 App start

```json
{
  "schemaVersion": "qaflow.flow.v1",
  "action": "start",
  "flow": {
    "id": "repo-setup",
    "title": "Repository setup",
    "description": "Collect setup choices from the user.",
    "steps": [
      {
        "id": "stack",
        "title": "Stack",
        "fields": [
          {
            "id": "runtime",
            "type": "select",
            "label": "Runtime",
            "required": true,
            "options": ["bun", "node", "deno"]
          }
        ]
      }
    ]
  }
}
```

### 3.2 App submit

```json
{
  "schemaVersion": "qaflow.flow.v1",
  "action": "submit",
  "sessionId": "session_123",
  "stepId": "stack",
  "answers": {
    "runtime": "bun"
  }
}
```

### 3.3 App cancel

```json
{
  "schemaVersion": "qaflow.flow.v1",
  "action": "cancel",
  "sessionId": "session_123"
}
```

### 3.4 Elicitation start

```json
{
  "schemaVersion": "qaflow.flow.v1",
  "action": "start",
  "flow": {
    "id": "repo-setup",
    "title": "Repository setup",
    "steps": [
      {
        "id": "stack",
        "title": "Stack",
        "fields": [
          {
            "id": "runtime",
            "type": "select",
            "label": "Runtime",
            "required": true,
            "options": ["bun", "node", "deno"]
          }
        ]
      }
    ]
  }
}
```

### 3.5 Completed result lookup

```json
{
  "schemaVersion": "qaflow.flow.v1",
  "sessionId": "session_123"
}
```

## 4. Top-Level Fields

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `schemaVersion` | string | yes | Starts at `qaflow.flow.v1`. |
| `action` | string | app and elicitation | `start`, `submit`, or `cancel`. |
| `flow` | object | start only | Flow definition. |
| `sessionId` | string | submit, cancel, retrieval | Server-issued ephemeral session identifier. |
| `stepId` | string | submit only | Step currently being submitted. |
| `answers` | object | submit only | User answers for the current step. |

## 5. Flow Definition Rules

### 5.1 Flow fields

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Stable flow identifier. |
| `title` | string | yes | User-visible title. |
| `description` | string | no | Optional supporting text. |
| `submitLabel` | string | no | Custom submit button label. |
| `steps` | array | yes | Ordered list of steps. |

### 5.2 Step fields

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Stable step identifier. |
| `title` | string | yes | Step title. |
| `description` | string | no | Optional helper text. |
| `fields` | array | yes | Ordered list of fields. |

### 5.3 Field definition

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Stable answer key. |
| `type` | string | yes | One of the supported field types. |
| `label` | string | yes | User-visible label. |
| `description` | string | no | Optional helper text. |
| `recommendation` | string | no | Optional recommended answer hint. |
| `required` | boolean | no | Defaults to `false`. |
| `defaultValue` | primitive or string array | no | Depends on field type. |
| `placeholder` | string | no | For text-like inputs. |
| `options` | array | select-like only | Array of option values or value-label objects. |
| `min` | number | number only | Inclusive minimum. |
| `max` | number | number only | Inclusive maximum. |

## 6. Supported Field Types

- `text`
- `textarea`
- `number`
- `checkbox`
- `select`
- `multiselect`

`multiselect` answers are native string arrays in app mode and may be compiled to boolean toggles during elicitation.

## 7. Tool Selection

### `request_user_input_app`

Use when the agent wants the embedded QAFlow UI and is prepared to drive an app session.

### `request_user_input_elicitation`

Use when the agent wants native host-mediated elicitation with no embedded app.

### `get_completed_result`

Use after a completed app session when the agent needs to read back the exact finalized answers by `sessionId`.

## 8. Response Shape

```json
{
  "status": "submitted",
  "flowId": "repo-setup",
  "answers": {
    "runtime": "bun"
  },
  "meta": {
    "interactionMode": "app",
    "stepCount": 1
  }
}
```

Possible status values:

- `submitted`
- `cancelled`
- `declined`

## 9. Contract Rationale

The contract is intentionally JSON-native and versioned.

- Raw JSON Schema is broader than the supported MVP field set and harder for an agent to author safely.
- JSONL is a poor fit for nested step and field metadata.
- Protobuf adds complexity without giving MCP JSON-RPC a real advantage here.
- TOON remains a good future optional import or export format, but not the canonical tool boundary.
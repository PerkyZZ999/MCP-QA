# QAFlow Usage Reference

Use this reference when you need concrete payload templates, tool-selection reminders, or a compact summary of the supported QAFlow DSL.

## Tool selection summary

| Tool | Use when | Notes |
| --- | --- | --- |
| `request_user_input_app` | The user should fill a richer embedded form | Start with `action: "start"`, then later retrieve by `sessionId` |
| `request_user_input_elicitation` | Native host prompts are enough | Start-only request |
| `get_completed_result` | You already started an app session and need the finalized answers | Retrieval is short-lived and session-based |

## App start example

```json
{
  "schemaVersion": "qaflow.flow.v1",
  "action": "start",
  "flow": {
    "id": "project-intake",
    "title": "Project intake",
    "description": "Collect the core setup decisions.",
    "submitLabel": "Confirm setup",
    "steps": [
      {
        "id": "basics",
        "title": "Basics",
        "fields": [
          {
            "id": "project_name",
            "type": "text",
            "label": "Project name",
            "required": true,
            "placeholder": "QAFlow"
          },
          {
            "id": "runtime",
            "type": "select",
            "label": "Runtime",
            "required": true,
            "recommendation": "Choose Bun unless another runtime is required.",
            "options": [
              { "value": "bun", "label": "Bun" },
              { "value": "node", "label": "Node.js" },
              { "value": "deno", "label": "Deno" }
            ]
          }
        ]
      },
      {
        "id": "preferences",
        "title": "Preferences",
        "fields": [
          {
            "id": "features",
            "type": "multiselect",
            "label": "MVP features",
            "options": ["auth", "tests", "docs", "ci"]
          },
          {
            "id": "notes",
            "type": "textarea",
            "label": "Extra notes"
          }
        ]
      }
    ]
  }
}
```

## Elicitation start example

The payload shape is the same as the app start request, but sent to `request_user_input_elicitation`.

Use this when you want QAFlow to guide the user through native elicitation rather than the embedded app.

## Completed result retrieval example

```json
{
  "schemaVersion": "qaflow.flow.v1",
  "sessionId": "your-session-id"
}
```

## Supported field types

### `text`

Short freeform string.

### `textarea`

Longer freeform string.

### `number`

Numeric input. Supports `min` and `max`.

### `checkbox`

Boolean input.

### `select`

Single choice. `options` can be strings or `{ value, label }` objects.

### `multiselect`

Multiple choices. Returns a string array in final answers. In elicitation mode, QAFlow may internally compile this into per-option booleans.

## Field authoring tips

- Use stable machine-friendly field IDs like `runtime`, `target_region`, `needs_ci`.
- Keep titles and labels readable for humans.
- Use `description` for context and `recommendation` for preferred answers.
- Use `defaultValue` only when there is a real default worth pre-filling.

## Operational reminders

- QAFlow sessions are ephemeral and in-memory only.
- App results are also retained only briefly.
- If retrieval fails, the form may still be in progress or the session may have expired.
- Do not expect the server to auto-switch between app and elicitation. You must pick the right tool yourself.
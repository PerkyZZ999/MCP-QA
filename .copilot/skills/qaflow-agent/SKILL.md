---
name: qaflow-agent
description: Use QAFlow MCP server to collect structured user input through forms or guided prompts. Trigger this skill whenever the user wants you to ask structured follow-up questions, open a form, run an intake or questionnaire, collect answers with dropdowns or checkboxes, reduce back-and-forth clarification, or retrieve finalized answers from a QAFlow session. Use it even when the user says "form", "wizard", "questionnaire", "intake", or "structured questions" without naming QAFlow explicitly.
---

# QAFlow Agent

QAFlow exposes three public tools:

- `request_user_input_app`
- `request_user_input_elicitation`
- `get_completed_result`

Always send `schemaVersion: "qaflow.flow.v1"`.

Do not use the legacy `request_user_input` tool name or a top-level `mode` field. The current public contract uses explicit tools instead.

If you need full payload examples or field-shape reminders, read `references/usage.md` before composing the tool call.

## Choose the right tool

Use `request_user_input_app` when the user should fill a richer embedded form, especially for multi-step flows, curated options, recommendation hints, or when you want the user to answer personally in the MCP App UI.

Use `request_user_input_elicitation` when a native host prompt is enough, the interaction is smaller, or you want to stay inside built-in elicitation instead of opening the QAFlow app.

Use `get_completed_result` only after an app flow has been started and you already have the `sessionId` from that start response.

## Build good QAFlow requests

Design flows with stable IDs, short titles, and only the supported field types:

- `text`
- `textarea`
- `number`
- `checkbox`
- `select`
- `multiselect`

Prefer `select` or `multiselect` when the answer space is known. Use `textarea` only for genuinely longer freeform input. Keep one concept per field so the final `answers` object stays clean.

Use `recommendation` to nudge the user toward a preferred value, but do not treat it as validation. Use `required` only when missing data would block the task.

Avoid unsupported MVP patterns:

- secrets or masked credentials
- file uploads
- conditional visibility or branching logic inside the flow
- nested arbitrary schemas

## App workflow

1. Call `request_user_input_app` with `action: "start"` and a valid flow.
2. When the result contains a step payload, save the returned `sessionId`.
3. Tell the user to complete the form in the embedded QAFlow app.
4. After the user says they submitted the form, call `get_completed_result` with that `sessionId`.
5. If retrieval says the result is missing, the form may still be in progress or the session may have expired. Confirm with the user and restart the flow if needed.

The app runtime itself handles `submit` and `cancel`. As an external agent, you will usually only need `start` plus later `get_completed_result`.

## Elicitation workflow

1. Call `request_user_input_elicitation` with `action: "start"` and the same flow DSL.
2. Let QAFlow drive the user prompts step by step.
3. Use the returned normalized result directly.

This path is especially good for quick native interactions where app retrieval is unnecessary.

## Result handling

QAFlow returns normalized answers in this conceptual shape:

```json
{
  "status": "submitted",
  "flowId": "project-intake",
  "answers": {
    "runtime": "bun"
  },
  "meta": {
    "interactionMode": "app",
    "stepCount": 2
  }
}
```

Possible `status` values are:

- `submitted`
- `cancelled`
- `declined`

When reporting results back to the user, preserve the raw values from `answers`. Do not silently rewrite option values into different identifiers.

## Working style

Prefer the smallest flow that can unblock the task. If the user only needs one or two clarifications, do not create a bloated intake. If the user needs to personally review and submit a form, prefer the app path. If you only need a quick structured confirmation, prefer elicitation.

## Examples to emulate

- A project intake form with runtime, feature selection, and notes
- A deployment questionnaire with hosting target, region, and CI preference
- A bug triage form asking severity, repro status, and expected behavior

The repo includes a ready-to-use example flow at `src/shared/fixtures/project-intake.ts`.
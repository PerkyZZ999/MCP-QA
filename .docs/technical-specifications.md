# Technical Specification: QAFlow

## 1. Chosen Technical Direction

### Core stack

- Runtime: Bun
- Language: TypeScript
- MCP server layer: official MCP TypeScript SDK
- MCP app layer: `@modelcontextprotocol/ext-apps`
- UI: React
- Validation: Zod
- App bundling: Bun standalone HTML build for the embedded MCP App view
- Distribution: Bun-native package binary exposed as `qaflow-mcp`

### Why this stack

- The official MCP SDK already exposes the elicitation APIs QAFlow needs.
- MCP Apps is the right abstraction for embedded UI instead of a private host contract.
- Bun covers package management, runtime, testing, bundling, and publishing.
- React gives the embedded app a maintainable rendering layer without needing a second build tool.

## 2. Key Architectural Decisions

### 2.1 Public tool surface

The server exposes three public tools:

- `request_user_input_app`
- `request_user_input_elicitation`
- `get_completed_result`

The app tool owns start, submit, and cancel actions for app sessions.

The elicitation tool is explicit and start-only.

The retrieval tool reads finalized app-session results by `sessionId`.

### 2.2 Contract format

QAFlow uses a versioned JSON DSL as the canonical tool contract.

Reasons:

- MCP tools already exchange JSON over JSON-RPC.
- A compact DSL is easier for agents to author than full JSON Schema.
- TOON remains interesting as a future optional import or export format, not the primary wire contract.

### 2.3 Interaction model

QAFlow does not auto-negotiate between app and elicitation at the public tool boundary anymore.

Instead, the caller chooses the exact interaction path by selecting the appropriate tool.

## 3. Capability Model

### MCP Apps path

- Rich multi-step UI
- Full support for the MVP field set
- Custom layout, styling, validation messaging, and submit flow

### Native elicitation path

- Uses MCP form elicitation
- Compiles the QAFlow DSL into one or more flat primitive steps
- Suitable for hosts or workflows that should stay in native elicitation

Important constraint:

- Native MCP elicitation uses a restricted subset of JSON Schema focused on flat primitive properties.

## 4. Data Model

### 4.1 Supported field types in v1

- `text`
- `textarea`
- `select`
- `multiselect`
- `checkbox`
- `number`

### 4.2 Response shape

Both interaction tools return a normalized result shape:

```json
{
	"status": "submitted",
	"flowId": "project-intake",
	"answers": {
		"project_name": "QAFlow",
		"platform": "web"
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

## 5. Runtime Flow

### 5.1 App flow

1. Agent calls `request_user_input_app` with `action: "start"`.
2. Server validates the DSL with Zod.
3. Server creates an app session and returns a UI-enabled result tied to the registered `ui://` resource.
4. The host renders the bundled MCP App view.
5. The view submits through `request_user_input_app` with `action: "submit"` or `action: "cancel"`.
6. Server returns either next-step state or final normalized answers.

### 5.2 Elicitation flow

1. Agent calls `request_user_input_elicitation` with `action: "start"`.
2. Server compiles the current step into the restricted elicitation schema format.
3. Server calls `ctx.mcpReq.elicitInput(...)`.
4. Accepted values are normalized into QAFlow answer format.
5. If more steps remain, the server repeats.
6. When complete, the server returns the final result.

### 5.3 Retrieval flow

1. App mode returns a `sessionId` when the session starts.
2. After the user finishes the app flow, the server stores the finalized result in short-lived memory.
3. The agent can call `get_completed_result` with that `sessionId` to read back the exact answers.

## 6. Session Strategy

- Ephemeral in-memory session store for active app sessions
- Short-lived in-memory completed-result store for finalized app submissions
- No database or file persistence in the MVP
- Expired sessions return recoverable restart guidance

## 7. Validation Strategy

### Request validation

- Validate the DSL structure
- Enforce supported field types and option shapes
- Reject unsupported nested or conditional constructs

### Submission validation

- Validate each answer against the normalized field definition
- Apply defaults where allowed
- Return structured field-level errors to the app view

## 8. Security Constraints

- No secret-specific fields in the MVP
- No durable server-side persistence of submitted answers
- No outbound submission from the embedded app except through the host-mediated MCP bridge
- Tight CSP for the app resource
- All user-submitted values are treated as untrusted input

The package also exposes a Bun-native executable entry named `qaflow-mcp`. During local development, `bun link` enables a minimal MCP configuration using `"command": "qaflow-mcp"`. After publishing, `bunx --bun qaflow-mcp` is the portable zero-install path.

The UI build will use Bun's standalone HTML mode, conceptually equivalent to:

```bash
bun build --compile --target=browser --minify ./src/app/mcp-app.html --outdir=dist
```

## 11. Future Extensions
- Conditional logic.
- Field groups and richer layouts.
- File uploads.
- Date and time input.
- Persisted drafts.
- Optional TOON import and export for compact LLM-facing flow definitions.
- Optional Code Mode-inspired helper tooling if the server grows beyond one primary interaction tool.

# QAFlow

QAFlow is an MCP server for collecting structured user input through two explicit interaction tools:

- `request_user_input_app` for the embedded MCP App flow
- `request_user_input_elicitation` for native MCP elicitation

It also exposes `get_completed_result` so an agent can fetch the exact finalized answers from a completed app session for a short time after submission.

## MCP Installation

### Simplest local setup

If you are developing from this repository, link the package once:

```bash
bun install
bun run build
bun run link:global
```

Then add this to your MCP config:

```json
{
    "qaflow-mcp": {
        "type": "stdio",
        "command": "qaflow-mcp"
    }
}
```

### Bun-native package execution

Once the package is published, the Bun-native config is:

```json
{
    "qaflow-mcp": {
        "type": "stdio",
        "command": "bunx",
        "args": ["--bun", "qaflow-mcp"]
    }
}
```

Bun resolves package executables through `bunx` or `bun run`, not reliably through bare `bun <package-name>` from an arbitrary working directory.

## Tool Surface

### `request_user_input_app`

This is the MCP Apps tool. It owns the app session lifecycle and accepts:

- `action: "start"`
- `action: "submit"`
- `action: "cancel"`

Use this when the host can render the embedded QAFlow app and the agent wants the richer multi-step UI.

### `request_user_input_elicitation`

This is the native elicitation tool. It accepts a start payload only and drives the flow through MCP elicitation prompts without opening the QAFlow app.

Use this when the workflow should stay in native elicitation.

### `get_completed_result`

This retrieves the finalized answers from a previously completed app session by `sessionId`.

## Local Development

```bash
bun install
bun run build
bun test
bun run start:stdio
```

Other useful commands:

- `bun run dev` for hot reload
- `bun run cli --help` for the packaged CLI
- `bun run release:check` for the full publish gate

## Retrieval Flow

When QAFlow runs in app mode, the agent receives a `sessionId` from the initial `request_user_input_app` start call. After the user submits the form in the MCP App, the server keeps the completed result in short-lived in-memory storage so the agent can fetch it with `get_completed_result`.

This is intended for observability and agent handoff, not durable persistence.

Example retrieval payload:

```json
{
    "schemaVersion": "qaflow.flow.v1",
    "sessionId": "your-session-id"
}
```

## Release Workflow

Run the full release gate locally before publishing:

```bash
bun run release:check
```

Publish with Bun:

```bash
bun publish
```

The repository includes GitHub Actions for CI and manual npm publishing with `NPM_CONFIG_TOKEN`.

## Sample Flow Fixture

The repository includes a ready-to-use multi-step fixture at [src/shared/fixtures/project-intake.ts](/mnt/data-z/MyProjects/MCP Servers/MCP-QA/src/shared/fixtures/project-intake.ts). It exercises the supported MVP field set and is the easiest starting point for local manual testing.

## Embedded App Constraints

The embedded app must stay self-contained because MCP hosts may sandbox resources aggressively.

- No remote scripts, stylesheets, fonts, analytics, or third-party assets.
- No direct network calls from the app UI.
- All app interactions must go through the host-mediated MCP bridge.
- Keep the bundled app compatible with restrictive CSP rules and iframe-like container constraints.

The detailed review is documented in [.docs/embedded-app-constraints.md](/mnt/data-z/MyProjects/MCP Servers/MCP-QA/.docs/embedded-app-constraints.md).

## Credits

QAFlow was created by Charles W ([PerkyZZ@GitHub](https://github.com/PerkyZZ)) with implementation support from GitHub Copilot.

## License

QAFlow is released under the MIT license.

## MVP Limitations

The current MVP deliberately excludes:

- conditional logic between fields or steps
- persisted drafts or durable server-side answer storage
- secret-handling or masked input types
- file uploads, date/time pickers, and richer field layouts
- host-specific UI affordances beyond MCP Apps support and native elicitation

These constraints are intentional so the server can keep a small, predictable tool surface across both interaction modes.
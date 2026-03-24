# Embedded App Constraints Review

This note captures the current QAFlow MVP constraints for the MCP App resource.

## CSP And Sandboxing

- Treat the host as if it may apply a restrictive Content Security Policy.
- Prefer one self-contained HTML bundle and avoid runtime asset fetching.
- Do not rely on remote fonts, CDNs, inline analytics, or injected third-party scripts.
- Assume the app may run in an iframe-like surface with limited global APIs.

## Communication Boundary

- The UI should communicate only through the MCP Apps bridge.
- All server interactions must go through `callServerTool`.
- The UI must not persist answers outside host-mediated flow state.

## Validation And Trust

- All values returned from the app remain untrusted and must be revalidated server-side.
- Client-side validation is only a UX aid.
- Session expiration and step mismatch handling must remain server-authoritative.

## Current Result

The current Bun-built standalone HTML approach is acceptable for the MVP because it keeps the resource self-contained and avoids external runtime dependencies.
import { describe, expect, it } from "bun:test";
import {
	EXTENSION_ID,
	RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import {
	resolveInteractionMode,
	supportsMcpApps,
} from "./resolve-interaction-mode";

function createServer(clientCapabilities?: Record<string, unknown>) {
	return {
		server: {
			getClientCapabilities: () => clientCapabilities,
		},
	} as unknown as McpServer;
}

describe("resolveInteractionMode", () => {
	it("treats missing MCP Apps capability data as unknown instead of unsupported", () => {
		const server = createServer();

		expect(supportsMcpApps(server)).toBe(false);
		expect(resolveInteractionMode(server, undefined)).toBe("app");
		expect(resolveInteractionMode(server, "app")).toBe("app");
	});

	it("falls back only when the host explicitly advertises no app mime support", () => {
		const server = createServer({
			extensions: {
				[EXTENSION_ID]: {
					mimeTypes: ["text/plain"],
				},
			},
		});

		expect(resolveInteractionMode(server, undefined)).toBe("elicitation");
		expect(resolveInteractionMode(server, "app")).toBeNull();
	});

	it("uses app mode when the host advertises the MCP Apps mime type", () => {
		const server = createServer({
			extensions: {
				[EXTENSION_ID]: {
					mimeTypes: [RESOURCE_MIME_TYPE],
				},
			},
		});

		expect(supportsMcpApps(server)).toBe(true);
		expect(resolveInteractionMode(server, undefined)).toBe("app");
		expect(resolveInteractionMode(server, "app")).toBe("app");
		expect(resolveInteractionMode(server, "elicitation")).toBe("elicitation");
	});
});

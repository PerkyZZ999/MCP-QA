import {
	EXTENSION_ID,
	getUiCapability,
	RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { InteractionMode } from "../../shared/types";

type ClientCapabilitiesWithExtensions = {
	extensions?: Record<string, unknown>;
} & Record<string, unknown>;

function getMcpAppsSupportState(server: McpServer) {
	const clientCapabilities = server.server.getClientCapabilities() as
		| ClientCapabilitiesWithExtensions
		| undefined;

	if (!clientCapabilities?.extensions?.[EXTENSION_ID]) {
		return "unknown" as const;
	}

	const uiCapability = getUiCapability(clientCapabilities);

	return uiCapability?.mimeTypes?.includes(RESOURCE_MIME_TYPE)
		? ("supported" as const)
		: ("unsupported" as const);
}

export function supportsMcpApps(server: McpServer) {
	return getMcpAppsSupportState(server) === "supported";
}

export function resolveInteractionMode(
	server: McpServer,
	requestedMode: InteractionMode | undefined,
) {
	const appSupportState = getMcpAppsSupportState(server);

	if (requestedMode === "app") {
		return appSupportState === "unsupported" ? null : "app";
	}

	if (requestedMode === "elicitation") {
		return "elicitation";
	}

	return appSupportState === "unsupported" ? "elicitation" : "app";
}

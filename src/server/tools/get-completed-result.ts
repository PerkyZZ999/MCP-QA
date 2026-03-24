import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

import { COMPLETED_RESULT_TOOL_NAME } from "../../shared/contracts";
import { getCompletedResultRequestSchema } from "../../shared/dsl";
import { createAppErrorPayload } from "../../shared/errors";
import type { AppPayload, GetCompletedResultRequest } from "../../shared/types";
import { sessionStore } from "../sessions/store";

function buildTextResult(
	text: string,
	structuredContent?: AppPayload,
): CallToolResult {
	return {
		content: [{ type: "text", text }],
		structuredContent: structuredContent as Record<string, unknown> | undefined,
	};
}

function buildErrorResult(
	payload: ReturnType<typeof createAppErrorPayload>,
): CallToolResult {
	return {
		isError: true,
		content: [{ type: "text", text: payload.message }],
		structuredContent: payload as unknown as Record<string, unknown>,
	};
}

async function handleGetCompletedResult(
	args: GetCompletedResultRequest,
): Promise<CallToolResult> {
	const result = sessionStore.getCompletedResult(args.sessionId);

	if (!result) {
		return buildErrorResult(createAppErrorPayload("completedResultNotFound"));
	}

	return buildTextResult(
		`QAFlow completed result retrieved for session ${args.sessionId}.`,
		{
			kind: "result",
			result,
		},
	);
}

export function registerGetCompletedResultTool(server: McpServer) {
	server.registerTool(
		COMPLETED_RESULT_TOOL_NAME,
		{
			title: "Get Completed Result",
			description:
				"Retrieve a short-lived completed QAFlow result for a previously started app session.",
			inputSchema: getCompletedResultRequestSchema,
		},
		async (args) => {
			const parsed = getCompletedResultRequestSchema.safeParse(args);

			if (!parsed.success) {
				return buildErrorResult(
					createAppErrorPayload("invalidGetResultPayload", {
						message:
							parsed.error.issues[0]?.message ??
							createAppErrorPayload("invalidGetResultPayload").message,
					}),
				);
			}

			return handleGetCompletedResult(parsed.data);
		},
	);
}

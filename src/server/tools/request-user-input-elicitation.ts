import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

import { ELICITATION_TOOL_NAME } from "../../shared/contracts";
import { startFlowRequestSchema } from "../../shared/dsl";
import { createAppErrorPayload } from "../../shared/errors";
import { normalizeFlow } from "../../shared/normalize";
import type {
	AppPayload,
	NormalizedFlowResult,
	StartFlowRequest,
} from "../../shared/types";
import { compileStepToElicitation } from "../validation/elicitation";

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

function buildFinalResult(
	flowId: string,
	answers: Record<string, unknown>,
	stepCount: number,
	status: "submitted" | "cancelled" | "declined" = "submitted",
): NormalizedFlowResult {
	return {
		status,
		flowId,
		answers: answers as NormalizedFlowResult["answers"],
		meta: {
			interactionMode: "elicitation",
			stepCount,
		},
	};
}

async function runElicitationFlow(
	server: McpServer,
	args: StartFlowRequest,
): Promise<CallToolResult> {
	const flow = normalizeFlow(args.flow);
	const answers: Record<string, unknown> = {};

	for (const step of flow.steps) {
		const compiled = compileStepToElicitation(step);
		const result = await server.server.elicitInput({
			mode: "form",
			message: step.description ?? step.title,
			requestedSchema: compiled.requestedSchema as never,
		});

		if (result.action === "cancel") {
			const final = buildFinalResult(
				flow.id,
				answers,
				flow.steps.length,
				"cancelled",
			);

			return buildTextResult(`QAFlow cancelled: ${flow.title}`, {
				kind: "result",
				result: final,
			});
		}

		if (result.action === "decline") {
			const final = buildFinalResult(
				flow.id,
				answers,
				flow.steps.length,
				"declined",
			);

			return buildTextResult(`QAFlow declined: ${flow.title}`, {
				kind: "result",
				result: final,
			});
		}

		Object.assign(
			answers,
			compiled.decode((result.content ?? {}) as Record<string, unknown>),
		);
	}

	const final = buildFinalResult(flow.id, answers, flow.steps.length);

	return buildTextResult(`QAFlow completed: ${flow.title}`, {
		kind: "result",
		result: final,
	});
}

export function registerRequestUserInputElicitationTool(server: McpServer) {
	server.registerTool(
		ELICITATION_TOOL_NAME,
		{
			title: "Request User Input (Elicitation)",
			description:
				"Ask the user for structured input through native MCP elicitation without opening the QAFlow app.",
			inputSchema: startFlowRequestSchema,
		},
		async (args) => {
			const parsed = startFlowRequestSchema.safeParse(args);

			if (!parsed.success) {
				return buildErrorResult(
					createAppErrorPayload("invalidStartPayload", {
						message:
							parsed.error.issues[0]?.message ??
							createAppErrorPayload("invalidStartPayload").message,
					}),
				);
			}

			return runElicitationFlow(server, parsed.data);
		},
	);
}

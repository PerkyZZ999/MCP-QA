import {
	RESOURCE_MIME_TYPE,
	registerAppResource,
	registerAppTool,
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

import { APP_RESOURCE_URI, APP_TOOL_NAME } from "../../shared/contracts";
import {
	cancelFlowRequestSchema,
	requestUserInputSchema,
	startFlowRequestSchema,
	submitFlowRequestSchema,
} from "../../shared/dsl";
import { createAppErrorPayload } from "../../shared/errors";
import { normalizeFlow } from "../../shared/normalize";
import type {
	AppPayload,
	AppStepPayload,
	CancelFlowRequest,
	NormalizedFlowResult,
	RequestUserInputArgs,
	StartFlowRequest,
	SubmitFlowRequest,
} from "../../shared/types";
import { sessionStore } from "../sessions/store";
import { validateAndNormalizeStepAnswers } from "../validation/answers";

const DIST_APP_URL = new URL("../../../dist/mcp-app.html", import.meta.url);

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

function buildStepPayload(sessionId: string): AppStepPayload | undefined {
	const session = sessionStore.get(sessionId);

	if (!session) {
		return undefined;
	}

	const step = session.flow.steps[session.currentStepIndex];

	return {
		kind: "step",
		sessionId: session.id,
		mode: "app",
		flow: {
			id: session.flow.id,
			title: session.flow.title,
			description: session.flow.description,
			submitLabel: session.flow.submitLabel,
		},
		step,
		stepIndex: session.currentStepIndex,
		stepCount: session.flow.steps.length,
		answers: session.answers,
	};
}

function buildFinalResult(
	flowId: string,
	answers: Record<string, unknown>,
	interactionMode: "app" | "elicitation",
	stepCount: number,
	status: "submitted" | "cancelled" | "declined" = "submitted",
): NormalizedFlowResult {
	return {
		status,
		flowId,
		answers: answers as NormalizedFlowResult["answers"],
		meta: {
			interactionMode,
			stepCount,
		},
	};
}

function storeCompletedResult(sessionId: string, result: NormalizedFlowResult) {
	sessionStore.storeCompletedResult(sessionId, result);
	return result;
}

async function readAppHtml() {
	const appFile = Bun.file(DIST_APP_URL);

	if (await appFile.exists()) {
		return await appFile.text();
	}

	return `<!doctype html><html><body><p>QAFlow app build missing. Run bun run build:ui.</p></body></html>`;
}

async function handleAppStart(args: StartFlowRequest): Promise<CallToolResult> {
	const flow = normalizeFlow(args.flow);
	const session = sessionStore.create(flow, "app");
	const payload = buildStepPayload(session.id);

	if (!payload) {
		return buildErrorResult(createAppErrorPayload("sessionCreationFailed"));
	}

	return buildTextResult(
		`QAFlow started: ${payload.flow.title} (${payload.stepIndex + 1}/${payload.stepCount})`,
		payload,
	);
}

async function handleAppCancel(
	args: CancelFlowRequest,
): Promise<CallToolResult> {
	const session = sessionStore.get(args.sessionId);

	if (!session) {
		return buildErrorResult(createAppErrorPayload("sessionNotFound"));
	}

	sessionStore.delete(args.sessionId);

	const result = storeCompletedResult(
		args.sessionId,
		buildFinalResult(
			session.flow.id,
			session.answers,
			"app",
			session.flow.steps.length,
			"cancelled",
		),
	);

	return buildTextResult(`QAFlow cancelled: ${session.flow.title}`, {
		kind: "result",
		result,
	});
}

async function handleAppSubmit(
	args: SubmitFlowRequest,
): Promise<CallToolResult> {
	const session = sessionStore.get(args.sessionId);

	if (!session) {
		return buildErrorResult(createAppErrorPayload("sessionNotFound"));
	}

	const step = session.flow.steps[session.currentStepIndex];

	if (!step || step.id !== args.stepId) {
		return buildErrorResult(createAppErrorPayload("stepMismatch"));
	}

	const validation = validateAndNormalizeStepAnswers(step, args.answers);

	if (Object.keys(validation.fieldErrors).length > 0) {
		return buildErrorResult(
			createAppErrorPayload("validationFailed", {
				fieldErrors: validation.fieldErrors,
			}),
		);
	}

	const updated = sessionStore.update(args.sessionId, (current) => ({
		...current,
		answers: { ...current.answers, ...validation.answers },
		currentStepIndex: current.currentStepIndex + 1,
	}));

	if (!updated) {
		return buildErrorResult(createAppErrorPayload("sessionUpdateFailed"));
	}

	if (updated.currentStepIndex >= updated.flow.steps.length) {
		sessionStore.delete(updated.id);
		const result = storeCompletedResult(
			updated.id,
			buildFinalResult(
				updated.flow.id,
				updated.answers,
				"app",
				updated.flow.steps.length,
			),
		);

		return buildTextResult(`QAFlow completed: ${updated.flow.title}`, {
			kind: "result",
			result,
		});
	}

	const payload = buildStepPayload(updated.id);

	if (!payload) {
		return buildErrorResult(createAppErrorPayload("nextStepFailed"));
	}

	return buildTextResult(
		`QAFlow step ${payload.stepIndex + 1}/${payload.stepCount}: ${payload.step.title}`,
		payload,
	);
}

async function handleRequestUserInput(
	args: RequestUserInputArgs,
): Promise<CallToolResult> {
	if (args.action === "start") {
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

		return handleAppStart(parsed.data);
	}

	if (args.action === "cancel") {
		const parsed = cancelFlowRequestSchema.safeParse(args);

		if (!parsed.success) {
			return buildErrorResult(
				createAppErrorPayload("invalidCancelPayload", {
					message:
						parsed.error.issues[0]?.message ??
						createAppErrorPayload("invalidCancelPayload").message,
				}),
			);
		}

		return handleAppCancel(parsed.data);
	}

	const parsed = submitFlowRequestSchema.safeParse(args);

	if (!parsed.success) {
		return buildErrorResult(
			createAppErrorPayload("invalidSubmitPayload", {
				message:
					parsed.error.issues[0]?.message ??
					createAppErrorPayload("invalidSubmitPayload").message,
			}),
		);
	}

	return handleAppSubmit(parsed.data);
}

export function registerRequestUserInputAppTool(server: McpServer) {
	registerAppTool(
		server,
		APP_TOOL_NAME,
		{
			title: "Request User Input (App)",
			description:
				"Ask the user for structured input through the QAFlow MCP App experience.",
			inputSchema: requestUserInputSchema,
			_meta: {
				ui: {
					resourceUri: APP_RESOURCE_URI,
					prefersBorder: true,
				},
			},
		},
		async (args) => handleRequestUserInput(args as RequestUserInputArgs),
	);

	registerAppResource(
		server,
		"QAFlow App",
		APP_RESOURCE_URI,
		{
			description: "Interactive QAFlow form renderer",
		},
		async () => ({
			contents: [
				{
					uri: APP_RESOURCE_URI,
					mimeType: RESOURCE_MIME_TYPE,
					text: await readAppHtml(),
					_meta: {
						ui: {
							prefersBorder: true,
						},
					},
				},
			],
		}),
	);
}

export const QAFLOW_ERROR_MESSAGES = {
	completedResultNotFound:
		"No completed QAFlow result was found for this session. It may still be in progress, expired, or never existed.",
	invalidCancelPayload: "Invalid cancel payload.",
	invalidGetResultPayload: "Invalid completed result lookup payload.",
	invalidStartPayload: "Invalid flow definition.",
	invalidSubmitPayload: "Invalid submit payload.",
	nextStepFailed: "Failed to load the next QAFlow step.",
	sessionCancelFailed: "Failed to cancel the QAFlow session.",
	sessionCreationFailed: "Failed to create the QAFlow session.",
	sessionNotFound:
		"This QAFlow session expired or does not exist anymore. Restart the flow.",
	sessionUpdateFailed: "Failed to update the QAFlow session.",
	stepMismatch:
		"The submitted QAFlow step does not match the active session step.",
	validationFailed: "Please fix the validation errors before continuing.",
} as const;

export type QAFlowErrorCode = keyof typeof QAFLOW_ERROR_MESSAGES;

export interface AppErrorPayload {
	kind: "error";
	code: QAFlowErrorCode;
	message: string;
	fieldErrors?: Record<string, string>;
	recoverable: boolean;
}

export function createAppErrorPayload(
	code: QAFlowErrorCode,
	options: {
		message?: string;
		fieldErrors?: Record<string, string>;
		recoverable?: boolean;
	} = {},
): AppErrorPayload {
	return {
		kind: "error",
		code,
		message: options.message ?? QAFLOW_ERROR_MESSAGES[code],
		fieldErrors: options.fieldErrors,
		recoverable: options.recoverable ?? true,
	};
}

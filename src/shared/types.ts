import type { AppErrorPayload } from "./errors";

export type InteractionMode = "app" | "elicitation";

export type FieldType =
	| "text"
	| "textarea"
	| "select"
	| "multiselect"
	| "checkbox"
	| "number";

export type PrimitiveAnswer = string | number | boolean;
export type AnswerValue = PrimitiveAnswer | string[];

export interface FieldOption {
	value: string;
	label: string;
}

export interface FlowField {
	id: string;
	type: FieldType;
	label: string;
	description?: string;
	recommendation?: string;
	required?: boolean;
	placeholder?: string;
	defaultValue?: AnswerValue;
	options?: Array<string | FieldOption>;
	min?: number;
	max?: number;
}

export interface FlowStep {
	id: string;
	title: string;
	description?: string;
	fields: FlowField[];
}

export interface FlowDefinition {
	id: string;
	title: string;
	description?: string;
	submitLabel?: string;
	steps: FlowStep[];
}

export interface StartFlowRequest {
	schemaVersion: "qaflow.flow.v1";
	action: "start";
	flow: FlowDefinition;
}

export interface SubmitFlowRequest {
	schemaVersion: "qaflow.flow.v1";
	action: "submit";
	sessionId: string;
	stepId: string;
	answers: Record<string, AnswerValue>;
}

export interface CancelFlowRequest {
	schemaVersion: "qaflow.flow.v1";
	action: "cancel";
	sessionId: string;
}

export interface GetCompletedResultRequest {
	schemaVersion: "qaflow.flow.v1";
	sessionId: string;
}

export type RequestUserInputArgs =
	| StartFlowRequest
	| SubmitFlowRequest
	| CancelFlowRequest;

export interface NormalizedFlowResult {
	status: "submitted" | "cancelled" | "declined";
	flowId: string;
	answers: Record<string, AnswerValue>;
	meta: {
		interactionMode: InteractionMode;
		stepCount: number;
	};
}

export interface AppStepPayload {
	kind: "step";
	sessionId: string;
	mode: "app";
	flow: {
		id: string;
		title: string;
		description?: string;
		submitLabel?: string;
	};
	step: FlowStep;
	stepIndex: number;
	stepCount: number;
	answers: Record<string, AnswerValue>;
}

export interface AppResultPayload {
	kind: "result";
	result: NormalizedFlowResult;
}

export type AppPayload = AppStepPayload | AppResultPayload | AppErrorPayload;

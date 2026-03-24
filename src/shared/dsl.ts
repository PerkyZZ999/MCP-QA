import { z } from "zod";

const optionSchema = z.union([
	z.string(),
	z.object({
		value: z.string().min(1),
		label: z.string().min(1),
	}),
]);

export const flowFieldSchema = z.object({
	id: z.string().min(1),
	type: z.enum([
		"text",
		"textarea",
		"select",
		"multiselect",
		"checkbox",
		"number",
	]),
	label: z.string().min(1),
	description: z.string().optional(),
	recommendation: z.string().optional(),
	required: z.boolean().optional(),
	placeholder: z.string().optional(),
	defaultValue: z
		.union([z.string(), z.number(), z.boolean(), z.array(z.string())])
		.optional(),
	options: z.array(optionSchema).optional(),
	min: z.number().optional(),
	max: z.number().optional(),
});

export const flowStepSchema = z.object({
	id: z.string().min(1),
	title: z.string().min(1),
	description: z.string().optional(),
	fields: z.array(flowFieldSchema).min(1),
});

export const flowDefinitionSchema = z.object({
	id: z.string().min(1),
	title: z.string().min(1),
	description: z.string().optional(),
	submitLabel: z.string().optional(),
	steps: z.array(flowStepSchema).min(1),
});

export const startFlowRequestSchema = z.object({
	schemaVersion: z.literal("qaflow.flow.v1"),
	action: z.literal("start"),
	flow: flowDefinitionSchema,
});

export const submitFlowRequestSchema = z.object({
	schemaVersion: z.literal("qaflow.flow.v1"),
	action: z.literal("submit"),
	sessionId: z.string().min(1),
	stepId: z.string().min(1),
	answers: z.record(
		z.string(),
		z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]),
	),
});

export const cancelFlowRequestSchema = z.object({
	schemaVersion: z.literal("qaflow.flow.v1"),
	action: z.literal("cancel"),
	sessionId: z.string().min(1),
});

export const getCompletedResultRequestSchema = z.object({
	schemaVersion: z.literal("qaflow.flow.v1"),
	sessionId: z.string().min(1),
});

export const requestUserInputSchema = z.discriminatedUnion("action", [
	startFlowRequestSchema,
	submitFlowRequestSchema,
	cancelFlowRequestSchema,
]);

export type RequestUserInput = z.infer<typeof requestUserInputSchema>;

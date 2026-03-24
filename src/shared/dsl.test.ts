import { describe, expect, it } from "bun:test";
import { validateStepAnswers } from "../server/validation/answers";
import {
	cancelFlowRequestSchema,
	getCompletedResultRequestSchema,
	startFlowRequestSchema,
} from "./dsl";

describe("startFlowRequestSchema", () => {
	it("accepts a minimal valid flow", () => {
		const result = startFlowRequestSchema.safeParse({
			schemaVersion: "qaflow.flow.v1",
			action: "start",
			flow: {
				id: "project-intake",
				title: "Project intake",
				steps: [
					{
						id: "basics",
						title: "Basics",
						fields: [
							{
								id: "project_name",
								type: "text",
								label: "Project name",
								recommendation: "Use the production-facing project name.",
								required: true,
							},
						],
					},
				],
			},
		});

		expect(result.success).toBe(true);

		if (!result.success) {
			throw result.error;
		}

		expect(result.data.flow.steps[0]?.fields[0]?.recommendation).toBe(
			"Use the production-facing project name.",
		);
	});
});

describe("cancelFlowRequestSchema", () => {
	it("accepts a valid cancel payload", () => {
		const result = cancelFlowRequestSchema.safeParse({
			schemaVersion: "qaflow.flow.v1",
			action: "cancel",
			sessionId: "session-123",
		});

		expect(result.success).toBe(true);
	});
});

describe("getCompletedResultRequestSchema", () => {
	it("accepts a valid completed result lookup payload", () => {
		const result = getCompletedResultRequestSchema.safeParse({
			schemaVersion: "qaflow.flow.v1",
			sessionId: "session-123",
		});

		expect(result.success).toBe(true);
	});
});

describe("validateStepAnswers", () => {
	it("returns field errors for missing required values", () => {
		const errors = validateStepAnswers(
			{
				id: "basics",
				title: "Basics",
				fields: [
					{
						id: "project_name",
						type: "text",
						label: "Project name",
						required: true,
					},
				],
			},
			{},
		);

		expect(errors.project_name).toBe("Project name is required.");
	});

	it("accepts a valid multiselect payload", () => {
		const errors = validateStepAnswers(
			{
				id: "preferences",
				title: "Preferences",
				fields: [
					{
						id: "features",
						type: "multiselect",
						label: "Features",
						options: ["auth", "tests", "docs"],
					},
				],
			},
			{
				features: ["auth", "docs"],
			},
		);

		expect(errors).toEqual({});
	});
});

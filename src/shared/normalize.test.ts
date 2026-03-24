import { describe, expect, it } from "bun:test";

import {
	normalizeAnswerRecord,
	normalizeFieldOptions,
	normalizeFlow,
} from "./normalize";

describe("normalizeFieldOptions", () => {
	it("deduplicates option values while preserving labels", () => {
		const options = normalizeFieldOptions([
			"bun",
			{ value: "node", label: "Node.js" },
			{ value: "bun", label: "Duplicate Bun" },
		]);

		expect(options).toEqual([
			{ value: "bun", label: "bun" },
			{ value: "node", label: "Node.js" },
		]);
	});
});

describe("normalizeAnswerRecord", () => {
	it("coerces number strings and deduplicates multiselect values", () => {
		const answers = normalizeAnswerRecord(
			{
				id: "preferences",
				title: "Preferences",
				fields: [
					{
						id: "port",
						type: "number",
						label: "Port",
					},
					{
						id: "features",
						type: "multiselect",
						label: "Features",
						options: ["auth", "tests", "docs"],
					},
				],
			},
			{
				port: "3001",
				features: ["tests", "docs", "tests", "unknown"],
			},
		);

		expect(answers).toEqual({
			port: 3001,
			features: ["tests", "docs"],
		});
	});
});

describe("normalizeFlow", () => {
	it("strips empty optional text and normalizes default values", () => {
		const flow = normalizeFlow({
			id: "project-intake",
			title: "Project intake",
			description: "   ",
			submitLabel: "   ",
			steps: [
				{
					id: "basics",
					title: "Basics",
					description: "",
					fields: [
						{
							id: "runtime",
							type: "select",
							label: "Runtime",
							recommendation:
								"Choose Bun unless you must target another runtime.",
							options: ["bun", { value: "node", label: "Node.js" }],
							defaultValue: "bun",
						},
					],
				},
			],
		});

		expect(flow.description).toBeUndefined();
		expect(flow.submitLabel).toBeUndefined();
		expect(flow.steps[0]?.description).toBeUndefined();
		expect(flow.steps[0]?.fields[0]?.options).toEqual([
			{ value: "bun", label: "bun" },
			{ value: "node", label: "Node.js" },
		]);
		expect(flow.steps[0]?.fields[0]?.recommendation).toBe(
			"Choose Bun unless you must target another runtime.",
		);
		expect(flow.steps[0]?.fields[0]?.defaultValue).toBe("bun");
	});
});

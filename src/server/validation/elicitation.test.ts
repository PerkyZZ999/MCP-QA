import { describe, expect, it } from "bun:test";

import { compileStepToElicitation } from "./elicitation";

describe("compileStepToElicitation", () => {
	it("compiles multiselect fields into boolean controls and decodes them back", () => {
		const compiled = compileStepToElicitation({
			id: "preferences",
			title: "Preferences",
			fields: [
				{
					id: "runtime",
					type: "select",
					label: "Runtime",
					recommendation: "Bun is recommended for this project.",
					required: true,
					options: ["bun", "node"],
				},
				{
					id: "features",
					type: "multiselect",
					label: "Features",
					options: ["auth", "tests"],
				},
			],
		});

		expect(compiled.requestedSchema).toMatchObject({
			type: "object",
			required: ["runtime"],
			properties: {
				runtime: {
					type: "string",
					description: "Recommendation: Bun is recommended for this project.",
					enum: ["bun", "node"],
				},
				features__auth: {
					type: "boolean",
				},
				features__tests: {
					type: "boolean",
				},
			},
		});

		expect(
			compiled.decode({
				runtime: "bun",
				features__auth: true,
				features__tests: false,
			}),
		).toEqual({
			runtime: "bun",
			features: ["auth"],
		});
	});
});

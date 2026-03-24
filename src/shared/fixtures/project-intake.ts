import type { FlowDefinition } from "../types";

export const sampleProjectIntakeFlow: FlowDefinition = {
	id: "project-intake",
	title: "Project intake",
	description: "Collect the core project setup decisions from the user.",
	submitLabel: "Confirm setup",
	steps: [
		{
			id: "basics",
			title: "Basics",
			description: "Capture the project identity and runtime.",
			fields: [
				{
					id: "project_name",
					type: "text",
					label: "Project name",
					required: true,
					placeholder: "QAFlow",
				},
				{
					id: "runtime",
					type: "select",
					label: "Runtime",
					required: true,
					defaultValue: "bun",
					options: [
						{ value: "bun", label: "Bun" },
						{ value: "node", label: "Node.js" },
						{ value: "deno", label: "Deno" },
					],
				},
			],
		},
		{
			id: "preferences",
			title: "Preferences",
			description: "Choose the first MVP features to scaffold.",
			fields: [
				{
					id: "features",
					type: "multiselect",
					label: "MVP features",
					options: ["auth", "tests", "docs", "ci"],
					defaultValue: ["tests", "docs"],
				},
				{
					id: "needs_hosting",
					type: "checkbox",
					label: "Need deployment guidance",
					defaultValue: true,
				},
			],
		},
	],
};

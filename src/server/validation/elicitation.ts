import { normalizeFieldOptions, normalizeStep } from "../../shared/normalize";
import type { AnswerValue, FlowField, FlowStep } from "../../shared/types";

function joinFieldDescription(field: FlowField) {
	const segments: string[] = [];

	if (field.description) {
		segments.push(field.description);
	}

	if (field.recommendation) {
		segments.push(`Recommendation: ${field.recommendation}`);
	}

	return segments.length > 0 ? segments.join("\n\n") : undefined;
}

function optionValue(option: string | { value: string; label: string }) {
	return typeof option === "string" ? option : option.value;
}

function optionLabel(option: string | { value: string; label: string }) {
	return typeof option === "string" ? option : option.label;
}

function toSchemaProperty(field: FlowField): Record<string, unknown> {
	switch (field.type) {
		case "text":
		case "textarea":
			return {
				type: "string",
				title: field.label,
				description: joinFieldDescription(field),
				default:
					typeof field.defaultValue === "string"
						? field.defaultValue
						: undefined,
			};
		case "select":
			return {
				type: "string",
				title: field.label,
				description: joinFieldDescription(field),
				enum: (field.options ?? []).map(optionValue),
				enumNames: (field.options ?? []).map(optionLabel),
				default:
					typeof field.defaultValue === "string"
						? field.defaultValue
						: undefined,
			};
		case "checkbox":
			return {
				type: "boolean",
				title: field.label,
				description: joinFieldDescription(field),
				default:
					typeof field.defaultValue === "boolean"
						? field.defaultValue
						: undefined,
			};
		case "number":
			return {
				type: "number",
				title: field.label,
				description: joinFieldDescription(field),
				minimum: field.min,
				maximum: field.max,
				default:
					typeof field.defaultValue === "number"
						? field.defaultValue
						: undefined,
			};
		default:
			return {
				type: "string",
				title: field.label,
				description: joinFieldDescription(field),
			};
	}
}

export function compileStepToElicitation(step: FlowStep) {
	const normalizedStep = normalizeStep(step);
	const properties: Record<string, unknown> = {};
	const required: string[] = [];
	const multiselectMap = new Map<string, string[]>();

	for (const field of normalizedStep.fields) {
		if (field.type === "multiselect") {
			const optionKeys: string[] = [];

			for (const option of normalizeFieldOptions(field.options)) {
				const value = optionValue(option);
				const key = `${field.id}__${value}`;
				properties[key] = {
					type: "boolean",
					title: `${field.label}: ${optionLabel(option)}`,
					description: joinFieldDescription(field),
					default: Array.isArray(field.defaultValue)
						? field.defaultValue.includes(value)
						: false,
				};
				optionKeys.push(key);
			}

			multiselectMap.set(field.id, optionKeys);
			continue;
		}

		properties[field.id] = toSchemaProperty(field);
		if (field.required) {
			required.push(field.id);
		}
	}

	return {
		requestedSchema: {
			type: "object",
			properties,
			required,
		},
		decode(content: Record<string, unknown>) {
			const answers: Record<string, AnswerValue> = {};

			for (const field of normalizedStep.fields) {
				if (field.type === "multiselect") {
					const selected: string[] = [];

					for (const option of normalizeFieldOptions(field.options)) {
						const value = optionValue(option);
						const key = `${field.id}__${value}`;

						if (content[key] === true) {
							selected.push(value);
						}
					}

					answers[field.id] = selected;
					continue;
				}

				const answer = content[field.id];

				if (answer !== undefined) {
					answers[field.id] = answer as AnswerValue;
				}
			}

			return answers;
		},
	};
}

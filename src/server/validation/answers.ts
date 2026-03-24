import {
	normalizeAnswerRecord,
	normalizeFieldOptions,
	normalizeStep,
} from "../../shared/normalize";
import type { AnswerValue, FlowField, FlowStep } from "../../shared/types";

function optionValues(field: FlowField) {
	return normalizeFieldOptions(field.options).map((option) => option.value);
}

function isMissingValue(value: AnswerValue | undefined) {
	return (
		value === undefined ||
		value === null ||
		value === "" ||
		(Array.isArray(value) && value.length === 0)
	);
}

function validateFieldValue(field: FlowField, value: AnswerValue | undefined) {
	if (isMissingValue(value)) {
		if (field.required) {
			return `${field.label} is required.`;
		}

		return undefined;
	}

	switch (field.type) {
		case "text":
		case "textarea":
		case "select":
			if (typeof value !== "string") {
				return `${field.label} must be a string.`;
			}

			if (field.type === "select" && !optionValues(field).includes(value)) {
				return `${field.label} must be one of the allowed options.`;
			}

			return undefined;
		case "multiselect":
			if (
				!Array.isArray(value) ||
				value.some((item) => typeof item !== "string")
			) {
				return `${field.label} must be a list of strings.`;
			}

			if (value.some((item) => !optionValues(field).includes(item))) {
				return `${field.label} contains an invalid option.`;
			}

			return undefined;
		case "checkbox":
			return typeof value === "boolean"
				? undefined
				: `${field.label} must be a boolean.`;
		case "number":
			if (typeof value !== "number" || Number.isNaN(value)) {
				return `${field.label} must be a number.`;
			}

			if (field.min !== undefined && value < field.min) {
				return `${field.label} must be at least ${field.min}.`;
			}

			if (field.max !== undefined && value > field.max) {
				return `${field.label} must be at most ${field.max}.`;
			}

			return undefined;
	}
}

export function validateAndNormalizeStepAnswers(
	step: FlowStep,
	answers: Record<string, unknown>,
) {
	const normalizedStep = normalizeStep(step);
	const normalizedAnswers = normalizeAnswerRecord(normalizedStep, answers);
	const fieldErrors: Record<string, string> = {};

	for (const field of normalizedStep.fields) {
		const error = validateFieldValue(field, normalizedAnswers[field.id]);

		if (error) {
			fieldErrors[field.id] = error;
		}
	}

	return {
		answers: normalizedAnswers,
		fieldErrors,
	};
}

export function validateStepAnswers(
	step: FlowStep,
	answers: Record<string, AnswerValue>,
) {
	return validateAndNormalizeStepAnswers(step, answers).fieldErrors;
}

import type {
	AnswerValue,
	FieldOption,
	FlowDefinition,
	FlowField,
	FlowStep,
} from "./types";

function emptyToUndefined(value: string | undefined) {
	if (value === undefined) {
		return undefined;
	}

	return value.trim().length > 0 ? value : undefined;
}

function toNonEmptyString(value: unknown) {
	if (typeof value !== "string") {
		return undefined;
	}

	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

export function normalizeFieldOption(
	option: string | FieldOption,
): FieldOption {
	return typeof option === "string"
		? { value: option, label: option }
		: { value: option.value, label: option.label };
}

export function normalizeFieldOptions(options?: Array<string | FieldOption>) {
	const normalized: FieldOption[] = [];
	const seen = new Set<string>();

	for (const option of options ?? []) {
		const next = normalizeFieldOption(option);

		if (!next.value || seen.has(next.value)) {
			continue;
		}

		seen.add(next.value);
		normalized.push(next);
	}

	return normalized;
}

export function normalizeAnswerValue(
	field: FlowField,
	value: unknown,
): AnswerValue | undefined {
	const options = normalizeFieldOptions(field.options);
	const allowedValues = options.map((option) => option.value);

	switch (field.type) {
		case "text":
		case "textarea":
			return typeof value === "string" && value.trim().length > 0
				? value
				: undefined;
		case "select": {
			const normalized = toNonEmptyString(value);

			if (!normalized) {
				return undefined;
			}

			return allowedValues.length === 0 || allowedValues.includes(normalized)
				? normalized
				: undefined;
		}
		case "multiselect": {
			if (!Array.isArray(value)) {
				return undefined;
			}

			const rawValues = Array.from(
				new Set(
					value
						.map((item) => toNonEmptyString(item))
						.filter((item): item is string => item !== undefined),
				),
			);

			if (allowedValues.length === 0) {
				return rawValues;
			}

			return allowedValues.filter((option) => rawValues.includes(option));
		}
		case "checkbox":
			if (typeof value === "boolean") {
				return value;
			}

			if (value === "true") {
				return true;
			}

			if (value === "false") {
				return false;
			}

			return undefined;
		case "number":
			if (typeof value === "number" && Number.isFinite(value)) {
				return value;
			}

			if (typeof value === "string") {
				const normalized = toNonEmptyString(value);

				if (!normalized) {
					return undefined;
				}

				const parsed = Number(normalized);
				return Number.isFinite(parsed) ? parsed : undefined;
			}

			return undefined;
	}
}

export function normalizeField(field: FlowField): FlowField {
	const normalizedOptions = normalizeFieldOptions(field.options);
	const normalizedField: FlowField = {
		...field,
		description: emptyToUndefined(field.description),
		recommendation: emptyToUndefined(field.recommendation),
		placeholder: emptyToUndefined(field.placeholder),
		required: field.required ?? false,
		options: normalizedOptions.length > 0 ? normalizedOptions : undefined,
	};

	const defaultValue = normalizeAnswerValue(
		normalizedField,
		field.defaultValue,
	);

	if (defaultValue !== undefined) {
		normalizedField.defaultValue = defaultValue;
	} else {
		delete normalizedField.defaultValue;
	}

	return normalizedField;
}

export function normalizeStep(step: FlowStep): FlowStep {
	return {
		...step,
		description: emptyToUndefined(step.description),
		fields: step.fields.map(normalizeField),
	};
}

export function normalizeFlow(flow: FlowDefinition): FlowDefinition {
	return {
		...flow,
		description: emptyToUndefined(flow.description),
		submitLabel: emptyToUndefined(flow.submitLabel),
		steps: flow.steps.map(normalizeStep),
	};
}

export function normalizeAnswerRecord(
	step: FlowStep,
	answers: Record<string, unknown>,
) {
	const normalizedStep = normalizeStep(step);
	const normalizedAnswers: Record<string, AnswerValue> = {};

	for (const field of normalizedStep.fields) {
		const normalizedValue = normalizeAnswerValue(field, answers[field.id]);

		if (normalizedValue !== undefined) {
			normalizedAnswers[field.id] = normalizedValue;
		}
	}

	return normalizedAnswers;
}

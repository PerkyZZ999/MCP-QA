import {
	applyDocumentTheme,
	applyHostFonts,
	applyHostStyleVariables,
	App as McpApp,
	type McpUiHostContext,
	type McpUiResourceTeardownResult,
	type McpUiToolCancelledNotification,
	type McpUiToolInputNotification,
	type McpUiToolInputPartialNotification,
} from "@modelcontextprotocol/ext-apps";
import { useEffect, useMemo, useRef, useState } from "react";

import { APP_TOOL_NAME, FLOW_SCHEMA_VERSION } from "../../shared/contracts";
import type { AppErrorPayload } from "../../shared/errors";
import { normalizeFieldOption } from "../../shared/normalize";
import type {
	AnswerValue,
	AppPayload,
	AppStepPayload,
	FlowField,
	RequestUserInputArgs,
} from "../../shared/types";

function firstTextContent(result: {
	content?: Array<{ type: string; text?: string }>;
}) {
	const item = result.content?.find((entry) => entry.type === "text");
	return item?.text;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function extractFlowTitle(argumentsValue: unknown) {
	if (!isRecord(argumentsValue) || argumentsValue.action !== "start") {
		return undefined;
	}

	const flow = argumentsValue.flow;

	if (!isRecord(flow) || typeof flow.title !== "string") {
		return undefined;
	}

	return flow.title;
}

function applySafeAreaInsets(hostContext?: McpUiHostContext | null) {
	const root = document.documentElement;
	const safeAreaInsets = hostContext?.safeAreaInsets;

	root.style.setProperty(
		"--safe-area-inset-top",
		safeAreaInsets ? `${safeAreaInsets.top}px` : "0px",
	);
	root.style.setProperty(
		"--safe-area-inset-right",
		safeAreaInsets ? `${safeAreaInsets.right}px` : "0px",
	);
	root.style.setProperty(
		"--safe-area-inset-bottom",
		safeAreaInsets ? `${safeAreaInsets.bottom}px` : "0px",
	);
	root.style.setProperty(
		"--safe-area-inset-left",
		safeAreaInsets ? `${safeAreaInsets.left}px` : "0px",
	);
}

function applyContainerDimensions(hostContext?: McpUiHostContext | null) {
	const root = document.documentElement;
	const dimensions = hostContext?.containerDimensions;

	root.style.removeProperty("width");
	root.style.removeProperty("max-width");
	root.style.removeProperty("height");
	root.style.removeProperty("max-height");

	if (!dimensions) {
		return;
	}

	if ("width" in dimensions && typeof dimensions.width === "number") {
		root.style.width = "100vw";
	} else if (
		"maxWidth" in dimensions &&
		typeof dimensions.maxWidth === "number"
	) {
		root.style.maxWidth = `${dimensions.maxWidth}px`;
	}

	if ("height" in dimensions && typeof dimensions.height === "number") {
		root.style.height = "100vh";
	} else if (
		"maxHeight" in dimensions &&
		typeof dimensions.maxHeight === "number"
	) {
		root.style.maxHeight = `${dimensions.maxHeight}px`;
	}
}

function applyHostContext(hostContext?: McpUiHostContext | null) {
	if (hostContext?.theme) {
		applyDocumentTheme(hostContext.theme);
	}

	if (hostContext?.styles?.variables) {
		applyHostStyleVariables(hostContext.styles.variables);
	}

	if (hostContext?.styles?.css?.fonts) {
		applyHostFonts(hostContext.styles.css.fonts);
	}

	if (hostContext?.displayMode) {
		document.documentElement.dataset.displayMode = hostContext.displayMode;
	}

	applySafeAreaInsets(hostContext);
	applyContainerDimensions(hostContext);
}

function parseToolInput(
	input:
		| McpUiToolInputNotification["params"]
		| McpUiToolInputPartialNotification["params"],
) {
	return input.arguments as Partial<RequestUserInputArgs> | undefined;
}

function collectInitialAnswers(
	step: AppStepPayload["step"],
	answers: Record<string, AnswerValue>,
) {
	const initial: Record<string, AnswerValue> = {};

	for (const field of step.fields) {
		const existing = answers[field.id];

		if (existing !== undefined) {
			initial[field.id] = existing;
			continue;
		}

		if (field.defaultValue !== undefined) {
			initial[field.id] = field.defaultValue;
			continue;
		}

		switch (field.type) {
			case "checkbox":
				initial[field.id] = false;
				break;
			case "multiselect":
				initial[field.id] = [];
				break;
			default:
				initial[field.id] = "";
				break;
		}
	}

	return initial;
}

function FieldRenderer(props: {
	field: FlowField;
	value: AnswerValue | undefined;
	error?: string;
	onChange: (value: AnswerValue) => void;
}) {
	const { field, value, error, onChange } = props;
	const controlId = `field-${field.id}`;

	return (
		<div className="field">
			<label className="field-label" htmlFor={controlId}>
				{field.label}
			</label>
			{field.recommendation ? (
				<span className="field-recommendation">
					Recommended: {field.recommendation}
				</span>
			) : null}
			{field.description ? (
				<span className="field-help">{field.description}</span>
			) : null}
			{field.type === "textarea" ? (
				<textarea
					id={controlId}
					className="control control-textarea"
					value={typeof value === "string" ? value : ""}
					placeholder={field.placeholder}
					onChange={(event) => onChange(event.currentTarget.value)}
				/>
			) : null}
			{field.type === "text" ? (
				<input
					id={controlId}
					className="control"
					type="text"
					value={typeof value === "string" ? value : ""}
					placeholder={field.placeholder}
					onChange={(event) => onChange(event.currentTarget.value)}
				/>
			) : null}
			{field.type === "number" ? (
				<input
					id={controlId}
					className="control"
					type="number"
					value={typeof value === "number" ? String(value) : ""}
					min={field.min}
					max={field.max}
					onChange={(event) => {
						const nextValue = event.currentTarget.value;
						onChange(nextValue === "" ? "" : Number(nextValue));
					}}
				/>
			) : null}
			{field.type === "checkbox" ? (
				<input
					id={controlId}
					className="control-checkbox"
					type="checkbox"
					checked={value === true}
					onChange={(event) => onChange(event.currentTarget.checked)}
				/>
			) : null}
			{field.type === "select" ? (
				<select
					id={controlId}
					className="control"
					value={typeof value === "string" ? value : ""}
					onChange={(event) => onChange(event.currentTarget.value)}
				>
					<option value="">Select an option</option>
					{(field.options ?? []).map((option) => {
						const normalized = normalizeFieldOption(option);

						return (
							<option key={normalized.value} value={normalized.value}>
								{normalized.label}
							</option>
						);
					})}
				</select>
			) : null}
			{field.type === "multiselect" ? (
				<div className="multiselect-list">
					{(field.options ?? []).map((option) => {
						const normalized = normalizeFieldOption(option);
						const selected = Array.isArray(value)
							? value.includes(normalized.value)
							: false;

						return (
							<label className="multiselect-option" key={normalized.value}>
								<input
									type="checkbox"
									checked={selected}
									onChange={(event) => {
										const current = Array.isArray(value) ? value : [];
										const next = event.currentTarget.checked
											? [...current, normalized.value]
											: current.filter((item) => item !== normalized.value);
										onChange(next);
									}}
								/>
								<span>{normalized.label}</span>
							</label>
						);
					})}
				</div>
			) : null}
			{error ? <span className="field-error">{error}</span> : null}
		</div>
	);
}

export function App() {
	const appRef = useRef<McpApp | null>(null);
	const [payload, setPayload] = useState<AppPayload | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
	const [generalError, setGeneralError] = useState<string | null>(null);
	const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
	const [flowTitle, setFlowTitle] = useState("QAFlow");

	useEffect(() => {
		const app = new McpApp(
			{ name: "QAFlow App", version: "0.1.0" },
			{ availableDisplayModes: ["inline"] },
			{
				autoResize: true,
			},
		);

		appRef.current = app;
		app.ontoolinputpartial = (params) => {
			const toolInput = parseToolInput(params);
			const nextTitle = extractFlowTitle(toolInput);

			if (nextTitle) {
				setFlowTitle(nextTitle);
			}
		};
		app.ontoolinput = (params) => {
			const toolInput = parseToolInput(params);
			const nextTitle = extractFlowTitle(toolInput);

			if (nextTitle) {
				setFlowTitle(nextTitle);
			}

			setGeneralError(null);
			setFieldErrors({});
		};
		app.ontoolresult = (result) => {
			const nextPayload = (result.structuredContent ??
				null) as AppPayload | null;
			setPayload(nextPayload);
			setGeneralError(
				result.isError ? (firstTextContent(result) ?? "Tool error") : null,
			);
			if (nextPayload?.kind === "step") {
				setFlowTitle(nextPayload.flow.title);
				setAnswers(
					collectInitialAnswers(nextPayload.step, nextPayload.answers),
				);
			}

			if (nextPayload?.kind === "error") {
				setFieldErrors(nextPayload.fieldErrors ?? {});
			} else {
				setFieldErrors({});
			}
		};
		app.ontoolcancelled = (
			params: McpUiToolCancelledNotification["params"],
		) => {
			setPayload({
				kind: "error",
				code: "sessionUpdateFailed",
				message: params.reason
					? `Tool execution was cancelled: ${params.reason}`
					: "Tool execution was cancelled by the host.",
				recoverable: true,
			} satisfies AppErrorPayload);
			setGeneralError(
				params.reason
					? `Tool execution was cancelled: ${params.reason}`
					: "Tool execution was cancelled by the host.",
			);
			setIsSubmitting(false);
		};
		app.onhostcontextchanged = () => {
			applyHostContext(app.getHostContext());
		};
		app.onteardown = async (): Promise<McpUiResourceTeardownResult> => {
			setIsSubmitting(false);
			setGeneralError("The host is closing the QAFlow app view.");
			return {};
		};

		void app
			.connect()
			.then(() => {
				applyHostContext(app.getHostContext());
			})
			.catch((error) => {
				console.error(error);
				setGeneralError(error instanceof Error ? error.message : String(error));
			});

		return () => {
			document.documentElement.removeAttribute("data-display-mode");
			void app.close();
		};
	}, []);

	const stepPayload = payload?.kind === "step" ? payload : null;
	const completionPayload = payload?.kind === "result" ? payload : null;

	const title = useMemo(() => {
		if (stepPayload) {
			return stepPayload.flow.title;
		}

		if (completionPayload) {
			return flowTitle;
		}

		return "QAFlow";
	}, [completionPayload, flowTitle, stepPayload]);

	async function submitCurrentStep() {
		if (!stepPayload || !appRef.current) {
			return;
		}

		setIsSubmitting(true);
		setGeneralError(null);

		try {
			const result = await appRef.current.callServerTool({
				name: APP_TOOL_NAME,
				arguments: {
					schemaVersion: FLOW_SCHEMA_VERSION,
					action: "submit",
					sessionId: stepPayload.sessionId,
					stepId: stepPayload.step.id,
					answers,
				},
			});

			const nextPayload = (result.structuredContent ??
				null) as AppPayload | null;
			setPayload(nextPayload);

			if (nextPayload?.kind === "step") {
				setAnswers(
					collectInitialAnswers(nextPayload.step, nextPayload.answers),
				);
				setFieldErrors({});
			} else if (nextPayload?.kind === "error") {
				setFieldErrors(nextPayload.fieldErrors ?? {});
				setGeneralError(nextPayload.message);
			}

			if (result.isError && !nextPayload) {
				setGeneralError(firstTextContent(result) ?? "Tool execution failed.");
			}
		} catch (error) {
			console.error(error);
			setGeneralError(error instanceof Error ? error.message : String(error));
		} finally {
			setIsSubmitting(false);
		}
	}

	async function cancelCurrentStep() {
		if (!stepPayload || !appRef.current) {
			return;
		}

		setIsSubmitting(true);
		setGeneralError(null);

		try {
			const result = await appRef.current.callServerTool({
				name: APP_TOOL_NAME,
				arguments: {
					schemaVersion: FLOW_SCHEMA_VERSION,
					action: "cancel",
					sessionId: stepPayload.sessionId,
				},
			});

			const nextPayload = (result.structuredContent ??
				null) as AppPayload | null;
			setPayload(nextPayload);
			setFieldErrors({});

			if (nextPayload?.kind === "error") {
				setGeneralError(nextPayload.message);
			}

			if (result.isError && !nextPayload) {
				setGeneralError(firstTextContent(result) ?? "Tool execution failed.");
			}
		} catch (error) {
			console.error(error);
			setGeneralError(error instanceof Error ? error.message : String(error));
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<main className="app-shell">
			<section className="panel">
				<p className="eyebrow">QAFlow</p>
				<h1>{title}</h1>
				{stepPayload ? (
					<>
						<p className="body-copy">
							Step {stepPayload.stepIndex + 1} of {stepPayload.stepCount}:{" "}
							{stepPayload.step.title}
						</p>
						{stepPayload.step.description ? (
							<p className="body-copy muted">{stepPayload.step.description}</p>
						) : null}
						<div className="form-grid">
							{stepPayload.step.fields.map((field) => (
								<FieldRenderer
									key={field.id}
									field={field}
									value={answers[field.id]}
									error={fieldErrors[field.id]}
									onChange={(value) => {
										setFieldErrors((current) => {
											if (!(field.id in current)) {
												return current;
											}

											const nextErrors = { ...current };
											delete nextErrors[field.id];
											return nextErrors;
										});
										setAnswers((current) => ({
											...current,
											[field.id]: value,
										}));
									}}
								/>
							))}
						</div>
						{generalError ? <p className="form-error">{generalError}</p> : null}
						<div className="actions">
							<button
								type="button"
								className="secondary-button"
								onClick={() => void cancelCurrentStep()}
								disabled={isSubmitting}
							>
								Cancel
							</button>
							<button
								type="button"
								className="primary-button"
								onClick={() => void submitCurrentStep()}
								disabled={isSubmitting}
							>
								{isSubmitting
									? "Submitting..."
									: stepPayload.stepIndex + 1 === stepPayload.stepCount
										? (stepPayload.flow.submitLabel ?? "Submit")
										: "Continue"}
							</button>
						</div>
					</>
				) : null}
				{completionPayload ? (
					<>
						<p className="body-copy">
							Status: <strong>{completionPayload.result.status}</strong>
						</p>
						<pre className="result-block">
							{JSON.stringify(completionPayload.result.answers, null, 2)}
						</pre>
					</>
				) : null}
				{!payload && !generalError ? (
					<p className="body-copy">
						Waiting for the first QAFlow tool result from the host.
					</p>
				) : null}
				{generalError && !stepPayload ? (
					<p className="form-error">{generalError}</p>
				) : null}
			</section>
		</main>
	);
}

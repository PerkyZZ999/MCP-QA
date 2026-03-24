import { randomUUID } from "node:crypto";

import type {
	AnswerValue,
	FlowDefinition,
	NormalizedFlowResult,
} from "../../shared/types";

const DEFAULT_SESSION_TTL_MS = 1000 * 60 * 30;

export interface FlowSession {
	id: string;
	flow: FlowDefinition;
	mode: "app" | "elicitation";
	currentStepIndex: number;
	answers: Record<string, AnswerValue>;
	createdAt: number;
	updatedAt: number;
}

export interface CompletedFlowResultRecord {
	sessionId: string;
	result: NormalizedFlowResult;
	storedAt: number;
}

interface InMemorySessionStoreOptions {
	ttlMs?: number;
	now?: () => number;
}

export class InMemorySessionStore {
	private readonly sessions = new Map<string, FlowSession>();
	private readonly completedResults = new Map<
		string,
		CompletedFlowResultRecord
	>();
	private readonly ttlMs: number;
	private readonly now: () => number;

	constructor(options: InMemorySessionStoreOptions = {}) {
		this.ttlMs = options.ttlMs ?? DEFAULT_SESSION_TTL_MS;
		this.now = options.now ?? Date.now;
	}

	create(flow: FlowDefinition, mode: "app" | "elicitation") {
		const now = this.now();
		const session: FlowSession = {
			id: randomUUID(),
			flow,
			mode,
			currentStepIndex: 0,
			answers: {},
			createdAt: now,
			updatedAt: now,
		};

		this.sessions.set(session.id, session);

		return session;
	}

	get(sessionId: string) {
		const session = this.sessions.get(sessionId);

		if (!session) {
			return undefined;
		}

		if (session.updatedAt + this.ttlMs < this.now()) {
			this.sessions.delete(sessionId);
			return undefined;
		}

		return session;
	}

	update(sessionId: string, updater: (session: FlowSession) => FlowSession) {
		const session = this.get(sessionId);

		if (!session) {
			return undefined;
		}

		const updated = updater({ ...session, answers: { ...session.answers } });
		updated.updatedAt = this.now();
		this.sessions.set(sessionId, updated);
		return updated;
	}

	delete(sessionId: string) {
		this.sessions.delete(sessionId);
	}

	storeCompletedResult(sessionId: string, result: NormalizedFlowResult) {
		this.completedResults.set(sessionId, {
			sessionId,
			result,
			storedAt: this.now(),
		});
	}

	getCompletedResult(sessionId: string) {
		const record = this.completedResults.get(sessionId);

		if (!record) {
			return undefined;
		}

		if (record.storedAt + this.ttlMs < this.now()) {
			this.completedResults.delete(sessionId);
			return undefined;
		}

		return record.result;
	}

	deleteCompletedResult(sessionId: string) {
		this.completedResults.delete(sessionId);
	}
}

export const sessionStore = new InMemorySessionStore();

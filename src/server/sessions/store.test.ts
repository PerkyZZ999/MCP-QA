import { describe, expect, it } from "bun:test";

import { InMemorySessionStore } from "./store";

describe("InMemorySessionStore", () => {
	it("stores and updates sessions", () => {
		let now = 100;
		const store = new InMemorySessionStore({
			ttlMs: 10_000,
			now: () => now,
		});

		const session = store.create(
			{
				id: "project-intake",
				title: "Project intake",
				steps: [
					{
						id: "basics",
						title: "Basics",
						fields: [
							{
								id: "runtime",
								type: "select",
								label: "Runtime",
								options: ["bun", "node"],
							},
						],
					},
				],
			},
			"app",
		);

		now = 250;
		const updated = store.update(session.id, (current) => ({
			...current,
			answers: {
				...current.answers,
				runtime: "bun",
			},
		}));

		expect(updated?.answers.runtime).toBe("bun");
		expect(store.get(session.id)?.answers.runtime).toBe("bun");
	});

	it("expires stale sessions", () => {
		let now = 0;
		const store = new InMemorySessionStore({
			ttlMs: 50,
			now: () => now,
		});

		const session = store.create(
			{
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
							},
						],
					},
				],
			},
			"app",
		);

		now = 100;
		expect(store.get(session.id)).toBeUndefined();
	});

	it("stores and expires completed results", () => {
		let now = 0;
		const store = new InMemorySessionStore({
			ttlMs: 50,
			now: () => now,
		});

		store.storeCompletedResult("session-123", {
			status: "submitted",
			flowId: "project-intake",
			answers: {
				runtime: "bun",
			},
			meta: {
				interactionMode: "app",
				stepCount: 1,
			},
		});

		expect(store.getCompletedResult("session-123")).toEqual({
			status: "submitted",
			flowId: "project-intake",
			answers: {
				runtime: "bun",
			},
			meta: {
				interactionMode: "app",
				stepCount: 1,
			},
		});

		now = 100;
		expect(store.getCompletedResult("session-123")).toBeUndefined();
	});
});

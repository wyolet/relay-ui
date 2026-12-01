import { describe, expect, it } from "bun:test";
import type { Budget } from "@/api/hooks/budgets";
import type { RateLimit } from "@/api/types/ratelimit";
import { limitCounts, limitRows } from "@/dashboard/limitRows";

const budget = (id: string, label: string, amountUsd: string): Budget => ({
	metadata: {
		id,
		name: id,
		displayName: label,
		owner: { kind: "team", id: "t1" },
	},
	spec: { amountUsd, period: "month", mode: "hard" },
});

const rateLimit = (id: string, enabled = true): RateLimit => ({
	metadata: { id, name: id },
	spec: {
		enabled,
		rules: [
			{
				amount: 1000,
				meter: "requests",
				strategy: "sliding-window",
				window: 60,
			},
		],
	},
});

describe("limitRows", () => {
	it("puts spend caps first, each kind by label, with its cap", () => {
		const rows = limitRows(
			[budget("b2", "Zeta cap", "50"), budget("b1", "Alpha cap", "12.4")],
			[rateLimit("r1")],
		);
		expect(rows.map((r) => [r.kind, r.label])).toEqual([
			["budget", "Alpha cap"],
			["budget", "Zeta cap"],
			["rateLimit", "r1"],
		]);
		expect(rows[0]).toMatchObject({
			cap: "$12.40 per month",
			owner: { kind: "team", id: "t1" },
		});
		expect(rows[2]?.cap).not.toBe("");
	});

	it("leaves catalog presets and system limits out", () => {
		const preset = rateLimit("p1");
		preset.metadata.owner = { kind: "provider", id: "anthropic" };
		const system = rateLimit("s1");
		system.metadata.owner = { kind: "system" };
		expect(
			limitRows([], [preset, system, rateLimit("r1")]).map((r) => r.id),
		).toEqual(["r1"]);
	});

	it("leaves disabled rate limits out", () => {
		expect(limitRows([], [rateLimit("r1", false)])).toEqual([]);
	});
});

describe("limitCounts", () => {
	it("names each kind it holds", () => {
		const rows = limitRows(
			[budget("b1", "A", "5"), budget("b2", "B", "5")],
			[rateLimit("r1")],
		);
		expect(limitCounts(rows)).toBe("2 spend caps, 1 rate limit");
		expect(limitCounts(limitRows([], [rateLimit("r1")]))).toBe("1 rate limit");
	});
});

import { describe, expect, it } from "bun:test";
import {
	blockerKinds,
	blockingKinds,
	kindCount,
	referenceKinds,
	referenceReason,
} from "@/shared/referringKinds";

describe("blockerKinds", () => {
	const groups = [
		{
			kind: "key",
			field: "metadata.owner.id",
			count: 2,
			hidden: 0,
			detachable: false,
			items: [
				{ id: "k1", name: "claude-code-353472" },
				{ id: "k2", name: "first-relay-key-477596" },
			],
		},
		{
			kind: "key",
			field: "spec.accountId",
			count: 3,
			hidden: 1,
			detachable: false,
			items: [{ id: "k1", name: "claude-code-353472" }],
		},
		{
			kind: "policy",
			field: "spec.poolIds",
			count: 1,
			hidden: 0,
			detachable: true,
			items: [{ id: "p1", name: "main" }],
		},
	];

	it("lists each row once, with every way it points at the target", () => {
		const [keys, policies] = blockerKinds(groups);
		expect(keys?.rows.map((r) => [r.id, r.reasons])).toEqual([
			["k1", ["owned by it", "runs under it"]],
			["k2", ["owned by it"]],
		]);
		expect(policies?.rows[0]?.detachable).toBe(true);
	});

	it("counts the most rows any one field hid", () => {
		const [keys] = blockerKinds(groups);
		expect(keys && kindCount(keys)).toBe("3 API keys");
	});
});

describe("referenceKinds", () => {
	it("names an unknown field plainly and a single row in the singular", () => {
		const [kind] = referenceKinds([
			{
				kind: "pool",
				id: "p1",
				name: "main",
				via: "spec.somethingNew",
				blocks: false,
				detachable: false,
			},
		]);
		expect(kind?.rows[0]?.reasons).toEqual(["points at it"]);
		expect(kind && kindCount(kind)).toBe("1 pool");
		expect(referenceReason("spec.poolIds")).toBe("draws on it");
	});
});

describe("blockingKinds", () => {
	it("keeps only the rows a delete refuses for", () => {
		const kinds = blockingKinds([
			{
				kind: "policy",
				id: "p1",
				name: "a",
				via: "spec.poolIds",
				blocks: false,
				detachable: false,
			},
			{
				kind: "host-binding",
				id: "b1",
				name: "b",
				via: "spec.pricingId",
				blocks: true,
				detachable: true,
			},
		]);
		expect(kinds.map((k) => [k.kind, k.rows.map((r) => r.detachable)])).toEqual(
			[["host-binding", [true]]],
		);
	});
});

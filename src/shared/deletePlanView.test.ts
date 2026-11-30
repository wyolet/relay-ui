import { describe, expect, it } from "bun:test";
import type { DeletePlan } from "@/api/hooks/deletePlans";
import {
	blockReason,
	deletedPlanMessage,
	deletePlanView,
	OTHER_SCOPE_LOSES_ACCESS,
} from "@/shared/deletePlanView";

function plan(patch: Partial<DeletePlan> = {}): DeletePlan {
	return {
		target: { kind: "service-account", id: "sa1", name: "scarlet" },
		deletes: [],
		deletesHidden: 0,
		changes: [],
		changesHidden: 0,
		blocks: [],
		blocksHidden: 0,
		implicit: 0,
		fingerprint: "sha256:x",
		...patch,
	};
}

describe("deletePlanView", () => {
	it("groups what goes by kind and flags a share another scope loses", () => {
		const view = deletePlanView(
			plan({
				deletes: [
					{
						kind: "key",
						id: "k1",
						name: "k1",
						via: "spec.principal.id",
						otherScope: false,
					},
					{
						kind: "account",
						id: "a1",
						name: "share",
						via: "spec.sourceAccountId",
						otherScope: true,
					},
					{
						kind: "key",
						id: "k2",
						name: "k2",
						via: "spec.principal.id",
						otherScope: false,
					},
				],
				implicit: 1,
			}),
		);
		expect(
			view.deletes.map((k) => [k.kind, k.rows.map((r) => r.reasons)]),
		).toEqual([
			["key", [["issued to it"], ["issued to it"]]],
			["account", [[OTHER_SCOPE_LOSES_ACCESS]]],
		]);
		expect(view.implicit).toBe(1);
		expect(view.blocked).toBe(false);
	});

	it("is blocked by a hidden block alone", () => {
		expect(deletePlanView(plan({ blocksHidden: 1 })).blocked).toBe(true);
	});

	it("reads a block by what it points at", () => {
		const block = {
			kind: "account",
			id: "a1",
			name: "sa-other",
			field: "spec.policyId",
			reason: "uses_policy" as const,
			target: { kind: "policy", id: "p1", name: "team-policy" },
		};
		expect(blockReason(block, "p1")).toBe("uses it");
		expect(blockReason(block, "sa1")).toBe("uses policy team-policy");
		expect(blockReason({ ...block, target: { kind: "policy" } }, "sa1")).toBe(
			"uses policy you can't see",
		);
		expect(blockReason({ ...block, reason: "not_permitted" }, "sa1")).toBe(
			"you may not change it, and the delete would",
		);
	});
});

describe("deletedPlanMessage", () => {
	it("counts the rows that went with it", () => {
		expect(deletedPlanMessage("team", "Platform", plan())).toBe(
			'Team "Platform" deleted.',
		);
		expect(
			deletedPlanMessage(
				"service account",
				"Scarlet",
				plan({
					deletes: [
						{
							kind: "key",
							id: "k1",
							name: "k1",
							via: "spec.principal.id",
							otherScope: false,
						},
					],
					deletesHidden: 1,
				}),
			),
		).toBe('Service account "Scarlet" deleted, with 2 rows that went with it.');
	});
});

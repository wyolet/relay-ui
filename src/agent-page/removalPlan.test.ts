import { describe, expect, it } from "bun:test";
import {
	agentRemovalPlan,
	isAgent,
	type RemovalInput,
} from "@/agent-page/removalPlan";
import type { Account } from "@/api/hooks/accounts";
import type { Pool } from "@/api/hooks/pools";
import type { Key } from "@/api/types/key";
import type { Policy } from "@/api/types/policy";

const SA = "sa-1";
const LANE = "acct-lane";

const key = (id: string): Key => ({
	metadata: { id, name: id },
	spec: { principal: { kind: "serviceaccount", id: SA }, keyHash: "" },
});
const lane = (policyId?: string): Account => ({
	metadata: { id: LANE, name: LANE },
	spec: {
		kind: "service",
		holder: { kind: "serviceaccount", id: SA },
		...(policyId ? { policyId } : {}),
	},
});
const account = lane("pol-own");
const other = (id: string, policyId: string): Account => ({
	metadata: { id, name: id },
	spec: { kind: "project", policyId },
});
const policy = (id: string, poolIds: string[] = []): Policy => ({
	metadata: { id, name: id },
	spec: { poolIds },
});
const pool = (id: string): Pool => ({
	metadata: { id, name: id },
	spec: { hostId: "h" },
});

const own = policy("pol-own", ["pool-a"]);

function input(patch: Partial<RemovalInput> = {}): RemovalInput {
	return {
		serviceAccount: { id: SA, label: "Indexer" },
		keys: [key("k1"), key("k2")],
		account,
		accounts: [account],
		labelledPolicies: [own],
		labelledPools: [pool("pool-a")],
		policies: [own],
		keptIds: new Set(),
		...patch,
	};
}

const ids = (i: RemovalInput) => agentRemovalPlan(i).deletes.map((w) => w.id);

describe("agentRemovalPlan", () => {
	it("deletes keys, then the service account, policy and pool", () => {
		expect(ids(input())).toEqual([
			"key:k1",
			"key:k2",
			"service-account",
			"policy:pol-own",
			"pool:pool-a",
		]);
		expect(agentRemovalPlan(input()).kept).toEqual([]);
	});

	it("keeps a labelled policy another account names, and its pool", () => {
		const plan = agentRemovalPlan(
			input({
				accounts: [
					account,
					other("acct-x", "pol-own"),
					other("acct-y", "pol-own"),
				],
			}),
		);
		expect(plan.deletes.map((w) => w.id)).toEqual([
			"key:k1",
			"key:k2",
			"service-account",
		]);
		expect(plan.kept).toEqual([
			{
				kind: "policy",
				id: "pol-own",
				label: "pol-own",
				reason: "used by 2 other accounts",
				inUse: true,
			},
			{
				kind: "pool",
				id: "pool-a",
				label: "pool-a",
				reason: "linked by policy pol-own",
				inUse: true,
			},
		]);
	});

	it("keeps a pool another policy links", () => {
		const plan = agentRemovalPlan(
			input({ policies: [own, policy("pol-other", ["pool-a"])] }),
		);
		expect(plan.deletes.map((w) => w.id)).not.toContain("pool:pool-a");
		expect(plan.kept).toMatchObject([
			{ id: "pool-a", reason: "linked by policy pol-other", inUse: true },
		]);
	});

	it("keeps an unticked row, and the pool its kept policy links", () => {
		const plan = agentRemovalPlan(input({ keptIds: new Set(["pol-own"]) }));
		expect(plan.deletes.map((w) => w.id)).toEqual([
			"key:k1",
			"key:k2",
			"service-account",
		]);
		expect(plan.kept).toMatchObject([
			{ id: "pol-own", reason: "unticked", inUse: false },
			{ id: "pool-a", reason: "linked by policy pol-own", inUse: true },
		]);
	});

	it("keeps an unticked pool", () => {
		const plan = agentRemovalPlan(input({ keptIds: new Set(["pool-a"]) }));
		expect(plan.deletes.map((w) => w.id)).toContain("policy:pol-own");
		expect(plan.kept).toMatchObject([{ id: "pool-a", inUse: false }]);
	});

	it("an agent with no labelled rows and no policy loses its keys and itself", () => {
		const plan = agentRemovalPlan(
			input({
				account: lane(),
				accounts: [lane()],
				labelledPolicies: [],
				labelledPools: [],
				policies: [],
			}),
		);
		expect(plan.deletes.map((w) => w.id)).toEqual([
			"key:k1",
			"key:k2",
			"service-account",
		]);
		expect(plan.kept).toEqual([]);
	});

	it("leaves a shared policy it names alone", () => {
		const shared = policy("pol-shared");
		expect(
			ids(
				input({
					account: lane("pol-shared"),
					accounts: [lane("pol-shared"), other("acct-x", "pol-shared")],
					labelledPolicies: [],
					labelledPools: [],
					policies: [shared],
				}),
			),
		).toEqual(["key:k1", "key:k2", "service-account"]);
	});
});

describe("isAgent", () => {
	it("reads the sa-type label", () => {
		expect(isAgent({ "sa-type": "agent" })).toBe(true);
		expect(isAgent({ "sa-type": "ci" })).toBe(false);
		expect(isAgent(undefined)).toBe(false);
	});
});

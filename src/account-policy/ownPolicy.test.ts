import { describe, expect, it } from "bun:test";
import { ownPolicyCase, ownPolicyWrites } from "@/account-policy/ownPolicy";
import type { Account } from "@/api/hooks/accounts";
import type { Policy } from "@/api/types/policy";

const team = { kind: "team" as const, id: "t1" };

function policy(id: string, owner: Policy["metadata"]["owner"]): Policy {
	return { metadata: { id, name: id, owner }, spec: { enabled: true } };
}

function account(id: string, policyId?: string): Account {
	return {
		metadata: { id, name: id },
		spec: { kind: "team", ...(policyId ? { policyId } : {}) },
	};
}

describe("ownPolicyCase", () => {
	it("creates when the account names no policy", () => {
		expect(ownPolicyCase("a1", [account("a1")], [], team)).toEqual({
			kind: "create",
		});
	});

	it("updates the scope's own policy no other account names", () => {
		const p = policy("p1", team);
		expect(ownPolicyCase("a1", [account("a1", "p1")], [p], team)).toEqual({
			kind: "update",
			policy: p,
		});
	});

	it("copies a policy other accounts name", () => {
		const p = policy("p1", team);
		expect(
			ownPolicyCase(
				"a1",
				[account("a1", "p1"), account("a2", "p1")],
				[p],
				team,
			),
		).toMatchObject({ kind: "copy", otherAccounts: 1, ownedElsewhere: false });
	});

	it("copies a preset the scope doesn't own", () => {
		const p = policy("p1", { kind: "host", id: "h1" });
		expect(ownPolicyCase("a1", [account("a1", "p1")], [p], team)).toMatchObject(
			{ kind: "copy", otherAccounts: 0, ownedElsewhere: true },
		);
	});

	it("is above the caller when the account's policy isn't visible", () => {
		expect(ownPolicyCase("a1", [account("a1", "p9")], [], team)).toEqual({
			kind: "above",
			policyId: "p9",
		});
	});
});

describe("ownPolicyWrites", () => {
	const kinds = (c: Parameters<typeof ownPolicyWrites>[0]) =>
		ownPolicyWrites(c, "the team").map((w) => w.kind);

	it("orders the requests per case", () => {
		const p = policy("p1", team);
		expect(kinds({ kind: "create" })).toEqual(["policyCreate", "policyBind"]);
		expect(kinds({ kind: "update", policy: p })).toEqual(["policyUpdate"]);
		expect(
			kinds({
				kind: "copy",
				policy: p,
				otherAccounts: 1,
				ownedElsewhere: false,
			}),
		).toEqual(["policyCopy", "policyUpdate", "policyBind"]);
		expect(kinds({ kind: "above", policyId: "p9" })).toEqual([]);
	});
});

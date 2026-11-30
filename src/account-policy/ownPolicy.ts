import type { Account } from "@/api/hooks/accounts";
import type { Policy, PolicySpec } from "@/api/types/policy";
import type { components } from "@/api/types.gen";

type Owner = components["schemas"]["Owner"];

/**
 * How one account gets a policy a form may change for it alone. An account
 * names one policy, so a form never adds a second:
 *   create: the account has none;
 *   update: its policy is the scope's own and no other account names it;
 *   copy:   its policy is someone else's (a preset) or other accounts name it.
 */
export type OwnPolicyCase =
	| { kind: "create" }
	| { kind: "update"; policy: Policy }
	| {
			kind: "copy";
			policy: Policy;
			otherAccounts: number;
			ownedElsewhere: boolean;
	  }
	| { kind: "above"; policyId: string };

export const POLICY_SET_ABOVE_LINE =
	"Limited by a policy you can't see or change. Ask whoever set it.";

function sameOwner(a: Owner | undefined, b: Owner | undefined): boolean {
	return (a?.kind ?? "") === (b?.kind ?? "") && (a?.id ?? "") === (b?.id ?? "");
}

export function ownPolicyCase(
	accountId: string,
	accounts: readonly Account[],
	policies: readonly Policy[],
	scopeOwner: Owner | undefined,
): OwnPolicyCase {
	const policyId = accounts.find((a) => a.metadata.id === accountId)?.spec
		.policyId;
	if (!policyId) return { kind: "create" };
	const policy = policies.find((p) => p.metadata.id === policyId);
	if (!policy) return { kind: "above", policyId };
	const others = accounts.filter(
		(a) => a.spec.policyId === policyId && a.metadata.id !== accountId,
	).length;
	const ownedElsewhere = !sameOwner(policy.metadata.owner, scopeOwner);
	if (others === 0 && !ownedElsewhere) return { kind: "update", policy };
	return { kind: "copy", policy, otherAccounts: others, ownedElsewhere };
}

/** One request of the sequence that leaves the account with its changed policy. */
export type OwnPolicyWrite = { id: string; label: string } & (
	| { kind: "policyCreate" }
	| { kind: "policyCopy"; sourceId: string }
	| { kind: "policyUpdate" }
	| { kind: "policyBind" }
);

/** The requests for a case, in order; `target` reads in the labels, e.g. "the team". */
export function ownPolicyWrites(
	policyCase: OwnPolicyCase,
	target: string,
): OwnPolicyWrite[] {
	const bind: OwnPolicyWrite = {
		kind: "policyBind",
		id: "policy-bind",
		label: `Apply the policy to ${target}`,
	};
	if (policyCase.kind === "above") return [];
	if (policyCase.kind === "create") {
		return [
			{ kind: "policyCreate", id: "policy-create", label: "Create the policy" },
			bind,
		];
	}
	const update: OwnPolicyWrite = {
		kind: "policyUpdate",
		id: "policy-update",
		label: "Update the policy",
	};
	if (policyCase.kind === "update") return [update];
	return [
		{
			kind: "policyCopy",
			id: "policy-copy",
			label: `Copy the policy for ${target}`,
			sourceId: policyCase.policy.metadata.id ?? "",
		},
		update,
		bind,
	];
}

/** The spec a write sends: `change` applied to what the policy holds now. */
export type PolicySpecChange = (spec: PolicySpec) => PolicySpec;
